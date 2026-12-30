import type { Profile } from '@anyoauth/node';

export interface UserRecord {
  id: string;
  subject: string;
  provider: string;
  providerSubject: string | null;
  name: string | null;
  username: string | null;
  email: string | null;
  emailVerified: boolean;
  avatarUrl: string | null;
  createdAt: string;
  lastSeenAt: string;
  loginCount: number;
}

export interface ProjectRecord {
  id: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  activeApiKeys?: number;
}

export interface ApiKeyRecord {
  id: string;
  projectId: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export interface OverviewStats {
  users: number;
  projects: number;
  activeApiKeys: number;
}

export function upsertUser(profile: Profile): Promise<string>;
export function ensureUserId(profile: Profile): Promise<string>;
export function listUsers(limit?: number): Promise<UserRecord[]>;
export function getOverviewStats(): Promise<OverviewStats>;
export function listProjectsByOwner(ownerId: string): Promise<ProjectRecord[]>;
export function getProjectForOwner(ownerId: string, projectId: string): Promise<ProjectRecord | null>;
export function createProject(ownerId: string, input: { name?: string; description?: string }): Promise<ProjectRecord>;
export function updateProject(
  ownerId: string,
  projectId: string,
  input: { name?: string; description?: string },
): Promise<ProjectRecord | null>;
export function deleteProject(ownerId: string, projectId: string): Promise<boolean>;
export function listApiKeys(projectId: string): Promise<ApiKeyRecord[]>;
export function createApiKey(
  projectId: string,
  name?: string,
): Promise<{ apiKey: ApiKeyRecord; secret: string }>;
export function revokeApiKey(projectId: string, keyId: string): Promise<boolean>;
