import { createAuth } from '@anyoauth/node/auth';

let auth;

/**
 * One auth instance per server process. Next.js can reuse module state across
 * requests, so the derived cookie keys are not rebuilt on every request.
 */
export function getAuth() {
  if (!auth) {
    if (!process.env.ANYOAUTH_CLIENT_ID || !process.env.ANYOAUTH_CLIENT_SECRET) {
      throw new Error('Set ANYOAUTH_CLIENT_ID and ANYOAUTH_CLIENT_SECRET.');
    }
    auth = createAuth({
      clientId: process.env.ANYOAUTH_CLIENT_ID,
      clientSecret: process.env.ANYOAUTH_CLIENT_SECRET,
      origin: process.env.APP_ORIGIN ?? 'http://localhost:3000',
      authPath: '/api/auth',
      returnTo: '/dashboard',
      onLogin: async (profile) => {
        const { upsertUser } = await import('./db.mjs');
        await upsertUser(profile);
      },
    });
  }
  return auth;
}

export function handle(request) {
  return getAuth().handle(request);
}
