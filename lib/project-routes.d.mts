import type { Profile } from '@anyoauth/node';
import type * as Db from './db.mjs';

export interface AuthResult {
  response?: Response;
  userId?: string;
  profile?: Profile;
}

export type Authenticate = (request: Request) => Promise<AuthResult>;

export interface ProjectRoutes {
  listProjects(request: Request): Promise<Response>;
  createProject(request: Request): Promise<Response>;
  getProject(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>;
  updateProject(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>;
  deleteProject(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>;
  listProjectKeys(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>;
  createProjectKey(request: Request, context: { params: Promise<{ id: string }> }): Promise<Response>;
  revokeProjectKey(
    request: Request,
    context: { params: Promise<{ id: string; keyId: string }> },
  ): Promise<Response>;
}

export function createProjectRoutes(deps: { authenticate: Authenticate; db: typeof Db }): ProjectRoutes;
