import { getCloudflareContext } from '@opennextjs/cloudflare';
import { createApiKeyMaterial } from './keys.mjs';
import { normalizeDescription, normalizeKeyName, normalizeProjectName, slugify } from './validation.mjs';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL,
    provider_subject TEXT,
    name TEXT,
    username TEXT,
    email TEXT,
    email_verified INTEGER NOT NULL DEFAULT 0,
    avatar_url TEXT,
    created_at TEXT NOT NULL,
    last_seen_at TEXT NOT NULL,
    login_count INTEGER NOT NULL DEFAULT 1
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE (owner_id, slug)
  )`,
  `CREATE TABLE IF NOT EXISTS api_keys (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    name TEXT NOT NULL,
    prefix TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    last_used_at TEXT,
    revoked_at TEXT,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
  )`,
  'CREATE INDEX IF NOT EXISTS projects_owner_idx ON projects(owner_id)',
  'CREATE INDEX IF NOT EXISTS api_keys_project_idx ON api_keys(project_id)',
];

const MISSING_DB_MESSAGE =
  'D1 binding DB is missing. Run `npm run db:init` for local development and bind a D1 database in wrangler.jsonc for deployment.';

/**
 * Build the data-access functions around a database provider. Production uses the
 * Cloudflare D1 binding; tests pass an in-memory stand-in.
 */
export function createDb(getDatabase) {
  let schemaReady;

  async function getDb() {
    const db = await getDatabase();
    if (!db) throw new Error(MISSING_DB_MESSAGE);
    if (!schemaReady) {
      schemaReady = db
        .batch(SCHEMA.map((statement) => db.prepare(statement)))
        .catch((error) => {
          schemaReady = null;
          throw error;
        });
    }
    await schemaReady;
    return db;
  }

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    subject: row.subject,
    provider: row.provider,
    providerSubject: row.provider_subject ?? null,
    name: row.name ?? null,
    username: row.username ?? null,
    email: row.email ?? null,
    emailVerified: Boolean(row.email_verified),
    avatarUrl: row.avatar_url ?? null,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
    loginCount: Number(row.login_count ?? 1),
  };
}

function mapProject(row) {
  if (!row) return null;
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    activeApiKeys: row.active_api_keys === undefined ? undefined : Number(row.active_api_keys),
  };
}

function mapApiKey(row) {
  if (!row) return null;
  return {
    id: row.id,
    projectId: row.project_id,
    name: row.name,
    prefix: row.prefix,
    createdAt: row.created_at,
    lastUsedAt: row.last_used_at ?? null,
    revokedAt: row.revoked_at ?? null,
  };
}

async function upsertUser(profile) {
  const db = await getDb();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const row = await db
    .prepare(
      `INSERT INTO users
        (id, subject, provider, provider_subject, name, username, email, email_verified, avatar_url, created_at, last_seen_at, login_count)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
       ON CONFLICT(subject) DO UPDATE SET
         provider = excluded.provider,
         provider_subject = excluded.provider_subject,
         name = excluded.name,
         username = excluded.username,
         email = excluded.email,
         email_verified = excluded.email_verified,
         avatar_url = excluded.avatar_url,
         last_seen_at = excluded.last_seen_at,
         login_count = users.login_count + 1
       RETURNING id`,
    )
    .bind(
      id,
      profile.subject,
      profile.provider,
      profile.providerSubject ?? null,
      profile.name ?? null,
      profile.username ?? null,
      profile.email ?? null,
      profile.emailVerified ? 1 : 0,
      profile.avatarUrl ?? null,
      now,
      now,
    )
    .first();
  return row?.id ?? id;
}

async function ensureUserId(profile) {
  const db = await getDb();
  const existing = await db.prepare('SELECT id FROM users WHERE subject = ?').bind(profile.subject).first();
  if (existing?.id) return existing.id;
  return upsertUser(profile);
}

async function listUsers(limit = 200) {
  const db = await getDb();
  const { results } = await db
    .prepare('SELECT * FROM users ORDER BY last_seen_at DESC, created_at DESC LIMIT ?')
    .bind(limit)
    .all();
  return (results ?? []).map(mapUser);
}

async function getOverviewStats() {
  const db = await getDb();
  const [users, projects, keys] = await Promise.all([
    db.prepare('SELECT COUNT(*) AS count FROM users').first(),
    db.prepare('SELECT COUNT(*) AS count FROM projects').first(),
    db.prepare('SELECT COUNT(*) AS count FROM api_keys WHERE revoked_at IS NULL').first(),
  ]);
  return {
    users: Number(users?.count ?? 0),
    projects: Number(projects?.count ?? 0),
    activeApiKeys: Number(keys?.count ?? 0),
  };
}

async function listProjectsByOwner(ownerId) {
  const db = await getDb();
  const { results } = await db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(*) FROM api_keys k WHERE k.project_id = p.id AND k.revoked_at IS NULL) AS active_api_keys
       FROM projects p
       WHERE p.owner_id = ?
       ORDER BY p.updated_at DESC, p.created_at DESC`,
    )
    .bind(ownerId)
    .all();
  return (results ?? []).map(mapProject);
}

async function getProjectForOwner(ownerId, projectId) {
  const db = await getDb();
  const row = await db
    .prepare(
      `SELECT p.*,
        (SELECT COUNT(*) FROM api_keys k WHERE k.project_id = p.id AND k.revoked_at IS NULL) AS active_api_keys
       FROM projects p
       WHERE p.id = ? AND p.owner_id = ?`,
    )
    .bind(projectId, ownerId)
    .first();
  return mapProject(row);
}

async function uniqueSlug(db, ownerId, base) {
  let slug = base;
  for (let attempt = 2; attempt < 100; attempt += 1) {
    const existing = await db.prepare('SELECT id FROM projects WHERE owner_id = ? AND slug = ?').bind(ownerId, slug).first();
    if (!existing) return slug;
    slug = `${base}-${attempt}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

async function createProject(ownerId, input) {
  const name = normalizeProjectName(input?.name);
  const description = normalizeDescription(input?.description);
  const db = await getDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const slug = await uniqueSlug(db, ownerId, slugify(name));
  await db
    .prepare('INSERT INTO projects (id, owner_id, name, slug, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, ownerId, name, slug, description, now, now)
    .run();
  return { id, ownerId, name, slug, description, createdAt: now, updatedAt: now, activeApiKeys: 0 };
}

async function updateProject(ownerId, projectId, input) {
  const name = normalizeProjectName(input?.name);
  const description = normalizeDescription(input?.description);
  const db = await getDb();
  const now = new Date().toISOString();
  const result = await db
    .prepare('UPDATE projects SET name = ?, description = ?, updated_at = ? WHERE id = ? AND owner_id = ?')
    .bind(name, description, now, projectId, ownerId)
    .run();
  if (!result.meta?.changes) return null;
  return getProjectForOwner(ownerId, projectId);
}

async function deleteProject(ownerId, projectId) {
  const db = await getDb();
  const project = await db.prepare('SELECT id FROM projects WHERE id = ? AND owner_id = ?').bind(projectId, ownerId).first();
  if (!project) return false;
  await db.batch([
    db.prepare('DELETE FROM api_keys WHERE project_id = ?').bind(projectId),
    db.prepare('DELETE FROM projects WHERE id = ? AND owner_id = ?').bind(projectId, ownerId),
  ]);
  return true;
}

async function listApiKeys(projectId) {
  const db = await getDb();
  const { results } = await db
    .prepare('SELECT * FROM api_keys WHERE project_id = ? ORDER BY created_at DESC')
    .bind(projectId)
    .all();
  return (results ?? []).map(mapApiKey);
}

async function createApiKey(projectId, nameInput) {
  const name = normalizeKeyName(nameInput);
  const db = await getDb();
  const { secret, prefix, hash } = await createApiKeyMaterial();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare('INSERT INTO api_keys (id, project_id, name, prefix, key_hash, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(id, projectId, name, prefix, hash, now)
    .run();
  return {
    apiKey: { id, projectId, name, prefix, createdAt: now, lastUsedAt: null, revokedAt: null },
    secret,
  };
}

async function revokeApiKey(projectId, keyId) {
  const db = await getDb();
  const now = new Date().toISOString();
  const result = await db
    .prepare('UPDATE api_keys SET revoked_at = ? WHERE id = ? AND project_id = ? AND revoked_at IS NULL')
    .bind(now, keyId, projectId)
    .run();
  return Boolean(result.meta?.changes);
}

  return {
    upsertUser,
    ensureUserId,
    listUsers,
    getOverviewStats,
    listProjectsByOwner,
    getProjectForOwner,
    createProject,
    updateProject,
    deleteProject,
    listApiKeys,
    createApiKey,
    revokeApiKey,
  };
}

const cloudflareDb = createDb(async () => {
  const { env } = await getCloudflareContext({ async: true });
  return env.DB;
});

export const upsertUser = (...args) => cloudflareDb.upsertUser(...args);
export const ensureUserId = (...args) => cloudflareDb.ensureUserId(...args);
export const listUsers = (...args) => cloudflareDb.listUsers(...args);
export const getOverviewStats = (...args) => cloudflareDb.getOverviewStats(...args);
export const listProjectsByOwner = (...args) => cloudflareDb.listProjectsByOwner(...args);
export const getProjectForOwner = (...args) => cloudflareDb.getProjectForOwner(...args);
export const createProject = (...args) => cloudflareDb.createProject(...args);
export const updateProject = (...args) => cloudflareDb.updateProject(...args);
export const deleteProject = (...args) => cloudflareDb.deleteProject(...args);
export const listApiKeys = (...args) => cloudflareDb.listApiKeys(...args);
export const createApiKey = (...args) => cloudflareDb.createApiKey(...args);
export const revokeApiKey = (...args) => cloudflareDb.revokeApiKey(...args);
