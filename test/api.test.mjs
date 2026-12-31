import test from 'node:test';
import assert from 'node:assert/strict';
import { createDb } from '../lib/db.mjs';
import { createProjectRoutes } from '../lib/project-routes.mjs';
import { hashApiKey } from '../lib/keys.mjs';
import { createFakeD1 } from './helpers/fake-d1.mjs';

const PROFILES = {
  alice: {
    subject: 'sub_alice',
    provider: 'google',
    providerSubject: 'google_alice',
    name: 'Alice Anderson',
    username: 'alice',
    email: 'alice@example.com',
    emailVerified: true,
    avatarUrl: null,
  },
  bob: {
    subject: 'sub_bob',
    provider: 'github',
    providerSubject: 'github_bob',
    name: 'Bob Brown',
    username: 'bob',
    email: 'bob@example.com',
    emailVerified: false,
    avatarUrl: null,
  },
};

const fakeD1 = createFakeD1();
const db = createDb(async () => fakeD1);

/**
 * Stand-in for lib/api.ts: the session is `Cookie: test_session=<who>`. The user
 * row is resolved from D1 by subject, exactly as apiUser does in production.
 */
async function authenticate(request) {
  const cookie = request.headers.get('cookie') ?? '';
  const match = /test_session=(alice|bob)/.exec(cookie);
  if (!match) return { response: Response.json({ error: 'unauthorized' }, { status: 401 }) };
  const userId = await db.ensureUserId(PROFILES[match[1]]);
  return { userId };
}

const routes = createProjectRoutes({ authenticate, db });

async function call(handler, { who, method = 'GET', body, params } = {}) {
  const init = {
    method,
    headers: {
      ...(who ? { Cookie: `test_session=${who}` } : {}),
      ...(body !== undefined && method !== 'GET' ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
  };
  const request = new Request('http://localhost:3000/api/projects', init);
  const response = await handler(request, params ? { params: Promise.resolve(params) } : undefined);
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

let aliceProject;
let aliceSecondProject;
let aliceKey;

test('every project and key route returns 401 without a session', async () => {
  const attempts = [
    [routes.listProjects],
    [routes.createProject, { method: 'POST', body: { name: 'X' } }],
    [routes.getProject, { params: { id: 'p' } }],
    [routes.updateProject, { method: 'PATCH', body: { name: 'X' }, params: { id: 'p' } }],
    [routes.deleteProject, { method: 'DELETE', params: { id: 'p' } }],
    [routes.listProjectKeys, { params: { id: 'p' } }],
    [routes.createProjectKey, { method: 'POST', body: { name: 'K' }, params: { id: 'p' } }],
    [routes.revokeProjectKey, { method: 'DELETE', params: { id: 'p', keyId: 'k' } }],
  ];
  for (const [handler, opts = {}] of attempts) {
    const result = await call(handler, opts);
    assert.equal(result.status, 401);
    assert.deepEqual(result.body, { error: 'unauthorized' });
  }
});

test('projects: create, unique slug, list, read, update and validation', async () => {
  const created = await call(routes.createProject, {
    who: 'alice',
    method: 'POST',
    body: { name: '  Acme   Website ', description: ' Marketing site ' },
  });
  assert.equal(created.status, 201);
  aliceProject = created.body.project;
  assert.equal(aliceProject.name, 'Acme Website');
  assert.equal(aliceProject.slug, 'acme-website');
  assert.equal(aliceProject.description, 'Marketing site');
  assert.equal(aliceProject.activeApiKeys, 0);
  assert.equal(fakeD1.dump().users.length, 1, 'the same user row is reused on each request');

  const second = await call(routes.createProject, {
    who: 'alice',
    method: 'POST',
    body: { name: 'Acme Website' },
  });
  assert.equal(second.status, 201);
  aliceSecondProject = second.body.project;
  assert.equal(aliceSecondProject.slug, 'acme-website-2');

  const list = await call(routes.listProjects, { who: 'alice' });
  assert.equal(list.status, 200);
  assert.equal(list.body.projects.length, 2);

  const detail = await call(routes.getProject, { who: 'alice', params: { id: aliceProject.id } });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.project.id, aliceProject.id);
  assert.deepEqual(detail.body.apiKeys, []);

  const updated = await call(routes.updateProject, {
    who: 'alice',
    method: 'PATCH',
    body: { name: 'Acme Platform', description: 'Updated description' },
    params: { id: aliceProject.id },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.project.name, 'Acme Platform');
  assert.equal(updated.body.project.description, 'Updated description');
  assert.equal(updated.body.project.slug, 'acme-website', 'slug stays stable when renamed');

  const blank = await call(routes.createProject, { who: 'alice', method: 'POST', body: { name: '   ' } });
  assert.equal(blank.status, 400);
  assert.equal(blank.body.error, 'validation_error');
  assert.match(blank.body.message, /required/i);

  const tooLong = await call(routes.createProject, {
    who: 'alice',
    method: 'POST',
    body: { name: 'x'.repeat(81) },
  });
  assert.equal(tooLong.status, 400);
  assert.match(tooLong.body.message, /80 characters/);

  const badJson = await call(routes.createProject, { who: 'alice', method: 'POST', body: '{"name":' });
  assert.equal(badJson.status, 400);
  assert.deepEqual(badJson.body, { error: 'invalid_json' });

  const badPatch = await call(routes.updateProject, {
    who: 'alice',
    method: 'PATCH',
    body: '{"name":',
    params: { id: aliceProject.id },
  });
  assert.equal(badPatch.status, 400);
  assert.deepEqual(badPatch.body, { error: 'invalid_json' });
});

test('API keys: the raw secret is returned once and only a hash + prefix are stored', async () => {
  const created = await call(routes.createProjectKey, {
    who: 'alice',
    method: 'POST',
    body: { name: 'Production' },
    params: { id: aliceProject.id },
  });
  assert.equal(created.status, 201);
  aliceKey = created.body.apiKey;
  const secret = created.body.secret;
  assert.match(secret, /^ao_live_[0-9a-f]{48}$/);
  assert.equal(aliceKey.name, 'Production');
  assert.equal(aliceKey.prefix, secret.slice(0, 16));
  assert.equal(aliceKey.revokedAt, null);
  assert.equal(aliceKey.keyHash, undefined, 'the hash is never returned to the client');
  assert.equal(JSON.stringify(created.body).includes('key_hash'), false);

  const stored = fakeD1.dump().apiKeys.find((key) => key.id === aliceKey.id);
  assert.equal(stored.key_hash, await hashApiKey(secret));
  assert.equal(stored.prefix, secret.slice(0, 16));
  assert.equal(JSON.stringify(stored).includes(secret), false, 'the raw key is not stored anywhere');

  const detail = await call(routes.getProject, { who: 'alice', params: { id: aliceProject.id } });
  assert.equal(detail.status, 200);
  assert.equal(detail.body.apiKeys.length, 1);
  assert.equal(detail.body.apiKeys[0].id, aliceKey.id);
  assert.equal(JSON.stringify(detail.body).includes(secret), false, 'the secret is never readable again');
  assert.equal(detail.body.project.activeApiKeys, 1);

  // An empty body falls back to the default key name; a bad name is rejected.
  const defaultKey = await call(routes.createProjectKey, {
    who: 'alice',
    method: 'POST',
    params: { id: aliceProject.id },
  });
  assert.equal(defaultKey.status, 201);
  assert.equal(defaultKey.body.apiKey.name, 'Default key');

  const tooLong = await call(routes.createProjectKey, {
    who: 'alice',
    method: 'POST',
    body: { name: 'k'.repeat(61) },
    params: { id: aliceProject.id },
  });
  assert.equal(tooLong.status, 400);
  assert.equal(tooLong.body.error, 'validation_error');
  assert.match(tooLong.body.message, /60 characters/);

  const list = await call(routes.listProjectKeys, { who: 'alice', params: { id: aliceProject.id } });
  assert.equal(list.status, 200);
  assert.equal(list.body.apiKeys.length, 2);
});

test('ownership: another signed-in user gets 404 on every project-scoped route', async () => {
  const projectId = aliceProject.id;
  const attempts = [
    [routes.getProject, {}],
    [routes.updateProject, { method: 'PATCH', body: { name: 'Hijacked' } }],
    [routes.deleteProject, { method: 'DELETE' }],
    [routes.listProjectKeys, {}],
    [routes.createProjectKey, { method: 'POST', body: { name: 'Stolen' } }],
    [routes.revokeProjectKey, { method: 'DELETE', params: { id: projectId, keyId: aliceKey.id } }],
  ];
  for (const [handler, opts] of attempts) {
    const result = await call(handler, {
      who: 'bob',
      ...opts,
      params: opts.params ?? { id: projectId },
    });
    assert.equal(result.status, 404, 'a non-owner must not see or change the project');
    assert.deepEqual(result.body, { error: 'not_found' });
  }

  // Nothing was changed by the rejected attempts.
  const detail = await call(routes.getProject, { who: 'alice', params: { id: projectId } });
  assert.equal(detail.body.project.name, 'Acme Platform');
  assert.equal(detail.body.apiKeys.length, 2);
  assert.equal(detail.body.apiKeys.every((key) => key.revokedAt === null), true);

  // Bob's list is empty, and slugs are unique per owner, not globally.
  const bobList = await call(routes.listProjects, { who: 'bob' });
  assert.deepEqual(bobList.body.projects, []);
  const bobProject = await call(routes.createProject, {
    who: 'bob',
    method: 'POST',
    body: { name: 'Acme Platform' },
  });
  assert.equal(bobProject.status, 201);
  assert.equal(bobProject.body.project.slug, 'acme-platform');
  assert.notEqual(bobProject.body.project.ownerId, aliceProject.ownerId);
});

test('revoking a key is immediate, returns 404 on repeat and keeps the key row', async () => {
  const revoked = await call(routes.revokeProjectKey, {
    who: 'alice',
    method: 'DELETE',
    params: { id: aliceProject.id, keyId: aliceKey.id },
  });
  assert.equal(revoked.status, 200);
  assert.deepEqual(revoked.body, { revoked: true });

  const again = await call(routes.revokeProjectKey, {
    who: 'alice',
    method: 'DELETE',
    params: { id: aliceProject.id, keyId: aliceKey.id },
  });
  assert.equal(again.status, 404);

  const detail = await call(routes.getProject, { who: 'alice', params: { id: aliceProject.id } });
  assert.equal(detail.body.project.activeApiKeys, 1);
  const key = detail.body.apiKeys.find((item) => item.id === aliceKey.id);
  assert.notEqual(key.revokedAt, null);
  assert.equal(detail.body.apiKeys.some((item) => item.id === aliceKey.id), true, 'revoked keys stay listed');

  const missing = await call(routes.revokeProjectKey, {
    who: 'alice',
    method: 'DELETE',
    params: { id: aliceProject.id, keyId: 'key_missing' },
  });
  assert.equal(missing.status, 404);
});

test('deleting a project removes its API keys and returns 404 afterwards', async () => {
  const removed = await call(routes.deleteProject, {
    who: 'alice',
    method: 'DELETE',
    params: { id: aliceProject.id },
  });
  assert.equal(removed.status, 200);
  assert.deepEqual(removed.body, { deleted: true });

  assert.equal(fakeD1.dump().apiKeys.some((key) => key.project_id === aliceProject.id), false);
  assert.equal(fakeD1.dump().projects.some((project) => project.id === aliceProject.id), false);

  const detail = await call(routes.getProject, { who: 'alice', params: { id: aliceProject.id } });
  assert.equal(detail.status, 404);

  const removedAgain = await call(routes.deleteProject, {
    who: 'alice',
    method: 'DELETE',
    params: { id: aliceProject.id },
  });
  assert.equal(removedAgain.status, 404);

  // Alice's other project is untouched.
  const remaining = await call(routes.listProjects, { who: 'alice' });
  assert.deepEqual(remaining.body.projects.map((project) => project.id), [aliceSecondProject.id]);
});
