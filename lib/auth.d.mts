import type { Profile } from '@anyoauth/node';

export interface ManagedAuth {
  handle(request: Request): Promise<Response>;
  getProfile(request: Request): Promise<Profile | null>;
  readonly origin: string;
  readonly authPath: string;
}

export function getAuth(): ManagedAuth;
export function handle(request: Request): Promise<Response>;
