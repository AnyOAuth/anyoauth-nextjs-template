# AnyOAuth Next.js template

Repository: <https://github.com/AnyOAuth/anyoauth-nextjs-template>
Hosted demo: <https://nextjs-template.anyoauth.com>

A full-stack Next.js 16 App Router starter with AnyOAuth login and a working dashboard for
**users, projects and API keys**. It runs on Cloudflare Workers with D1, built with OpenNext.

Use this as the starting point for any app that needs accounts: users sign in with Google or GitHub
through AnyOAuth, their profile is stored in D1 keyed by `profile.subject`, and the dashboard lets
them create projects and issue API keys.

## What is included

- **AnyOAuth login** — `app/api/auth/[...anyoauth]/route.ts` forwards login, callback, profile and
  logout to the `@anyoauth/node` managed handler. Sessions are encrypted HttpOnly cookies; no session
  table is required.
- **Users** — every successful login upserts a row in `users` (subject, provider, name, email,
  avatar, login count, last seen). Linked accounts are matched by subject, never by email.
- **Projects** — the dashboard lists, creates, edits and deletes projects owned by the signed-in
  user, with unique slugs and ownership checks on every API route.
- **API keys** — each project can create and revoke keys. Only a SHA-256 hash is stored; the raw
  `ao_live_…` key is shown once.
- **Dashboard** — overview stats and recent users, users table, projects list and detail pages,
  account settings and sign out.
- **Worker + D1** — `wrangler.jsonc` binds `DB`, migrations live in `migrations/`, and the template
  deploys with OpenNext on Cloudflare Workers.

## Quick start

1. Create an AnyOAuth project at <https://app.anyoauth.com> and register:

   ```
   http://localhost:3000/api/auth/callback
   ```

2. Copy `.env.example` to `.env.local` and fill in:

   ```sh
   APP_ORIGIN=http://localhost:3000
   ANYOAUTH_CLIENT_ID=prj_...
   ANYOAUTH_CLIENT_SECRET=...
   ```

3. Clone the repository, install dependencies, initialize the local D1 database and start the dev
   server:

   ```sh
   git clone https://github.com/AnyOAuth/anyoauth-nextjs-template.git
   cd anyoauth-nextjs-template
   npm install
   npm run db:init
   npm run dev
   ```

4. Open <http://localhost:3000>, continue with Google or GitHub, and create a project.

The `DB` binding is read through `getCloudflareContext()`; `initOpenNextCloudflareForDev()` in
`next.config.ts` exposes the local Wrangler D1 database to `next dev`.

## Scripts

```sh
npm run dev        # next dev on http://localhost:3000
npm run build      # production Next.js build
npm run typecheck  # tsc --noEmit
npm test           # node:test auth, validation, API route and landing tests (17 tests)
npm run db:init    # apply migrations/0001_init.sql to the local D1 database
npm run preview    # build + preview the Worker locally with OpenNext
npm run deploy     # build + deploy the Worker with OpenNext
```

## Deploy to Cloudflare Workers

1. Create the database and copy its id into `wrangler.jsonc` (`d1_databases[0].database_id`):

   ```sh
   npx wrangler d1 create anyoauth-nextjs-template
   ```

2. Apply the schema:

   ```sh
   npx wrangler d1 execute DB --remote --file=./migrations/0001_init.sql
   ```

3. Set the Worker origin in `wrangler.jsonc` (`vars.APP_ORIGIN`) and register
   `${APP_ORIGIN}/api/auth/callback` in the AnyOAuth project.

4. Store the secrets and deploy:

   ```sh
   npx wrangler secret put ANYOAUTH_CLIENT_ID
   npx wrangler secret put ANYOAUTH_CLIENT_SECRET
   npm run deploy
   ```

The hosted demo uses `wrangler.demo.jsonc` (Worker `anyoauth-nextjs-template-demo`, D1
`anyoauth-nextjs-template-demo`, custom domain `nextjs-template.anyoauth.com`):

```sh
npx opennextjs-cloudflare build
npx wrangler deploy --config wrangler.demo.jsonc
```

## Project structure

```text
app/
  api/auth/[...anyoauth]/route.ts   # AnyOAuth managed handler
  api/projects/                     # projects REST API + ownership checks
  api/projects/[id]/keys/           # project API keys create / revoke
  dashboard/                        # overview, users, projects, settings
  page.tsx                          # landing + sign in
components/                         # client forms and nav
lib/
  auth.mjs                          # createAuth with onLogin -> D1
  db.mjs                            # D1 users / projects / api_keys queries
  project-routes.mjs                # project and API-key route handlers (tested with a fake D1)
  session.ts                        # requireProfile() for server components
  validation.mjs                    # slug and input validation
migrations/0001_init.sql            # D1 schema
wrangler.jsonc                      # Worker + DB binding
```

## Security notes

- The client secret is read only on the server. Never put it in a `NEXT_PUBLIC_` variable.
- Find users by `profile.subject`, not by email. If an email already belongs to another identity,
  add an explicit account-linking flow instead of merging profiles.
- API keys are stored as SHA-256 hashes and never returned again after creation.
- Every project route checks `owner_id`; do not assume a client-supplied owner.
- The API route handlers in `lib/project-routes.mjs` are covered by `test/api.test.mjs`
  (authentication, CRUD, ownership, key hashing/revocation) against an in-memory D1 stand-in.
- The auth route must stay dynamic (`force-dynamic`); do not statically pre-render `/api/auth/*`.
- Landing-page checks in `test/landing.test.mjs` guard the skip link, focus styles, copy and code
  card line length so the hero stays readable without horizontal scrolling.
