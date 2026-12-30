import { NextResponse } from 'next/server';
import type { Profile } from '@anyoauth/node';
import { ensureUserId } from './db.mjs';
import { profileFromRequest } from './session';

type ApiAuth =
  | { response: NextResponse; profile?: never; userId?: never }
  | { response?: never; profile: Profile; userId: string };

export async function apiUser(request: Request): Promise<ApiAuth> {
  const profile = await profileFromRequest(request);
  if (!profile) {
    return { response: NextResponse.json({ error: 'unauthorized' }, { status: 401 }) };
  }
  const userId = await ensureUserId(profile);
  return { profile, userId };
}
