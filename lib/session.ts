import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Profile } from '@anyoauth/node';
import { getAuth } from './auth.mjs';

export async function getSessionProfile(): Promise<Profile | null> {
  const store = await headers();
  const origin = process.env.APP_ORIGIN ?? 'http://localhost:3000';
  const cookie = store.get('cookie') ?? '';
  const request = new Request(`${origin}/`, {
    headers: cookie ? { cookie } : undefined,
  });
  return getAuth().getProfile(request);
}

export async function requireProfile(): Promise<Profile> {
  const profile = await getSessionProfile();
  if (!profile) redirect('/');
  return profile;
}

export async function profileFromRequest(request: Request): Promise<Profile | null> {
  return getAuth().getProfile(request);
}
