import test from 'node:test';
import assert from 'node:assert/strict';

process.env.APP_ORIGIN = 'http://localhost:3000';
process.env.ANYOAUTH_CLIENT_ID = 'prj_test';
process.env.ANYOAUTH_CLIENT_SECRET = 'test_secret_that_is_long_enough_for_derivation';

const { handle } = await import('../lib/auth.mjs');
const request = (path, init) => new Request(`http://localhost:3000${path}`, init);

test('returns 401 for an anonymous profile read', async () => {
  const response = await handle(request('/api/auth/profile'));
  assert.equal(response.status, 401);
  assert.match(response.headers.get('cache-control') ?? '', /no-store/);
});

test('rejects logout without the configured origin', async () => {
  const response = await handle(request('/api/auth/logout', { method: 'POST' }));
  assert.equal(response.status, 403);
});

test('rejects unsupported login providers', async () => {
  const response = await handle(request('/api/auth/login/email'));
  assert.equal(response.status, 400);
});

test('returns 404 outside the auth mount', async () => {
  const response = await handle(request('/not-auth'));
  assert.equal(response.status, 404);
});
