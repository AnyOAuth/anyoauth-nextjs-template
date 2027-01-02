import Link from 'next/link';
import { LoginButtons } from '@/components/login-buttons';

interface HomeProps {
  searchParams: Promise<{ auth_error?: string }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const { auth_error: authError } = await searchParams;

  return (
    <div className="landing">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="landing-nav">
        <a className="brand" href="https://anyoauth.com" target="_blank" rel="noreferrer">
          <span className="brand-mark">AO</span>
          <span>AnyOAuth Starter</span>
        </a>
        <div className="landing-actions">
          <a className="btn btn-secondary btn-small" href="https://anyoauth.com" target="_blank" rel="noreferrer">
            AnyOAuth
          </a>
          <a className="btn btn-primary btn-small" href="https://anyoauth.com/docs/" target="_blank" rel="noreferrer">
            Docs
          </a>
        </div>
      </header>

      <main id="main" className="hero" tabIndex={-1}>
        <div>
          <span className="eyebrow">Next.js 16 · Cloudflare Workers · D1</span>
          <h1>Sign-in, users, projects and API keys — ready on day one.</h1>
          <p className="lede">
            A full-stack Next.js template wired to AnyOAuth. The managed handler owns login, callback,
            profile and logout, while the dashboard gives every signed-in user their own projects and
            API keys.
          </p>
          {authError && (
            <p className="alert" role="alert">
              Sign-in failed ({authError}). Please try again.
            </p>
          )}
          <LoginButtons />
          <p className="hero-note">
            Auth is mounted at <code>/api/auth</code>. No password table and no provider credentials
            in your app.
          </p>
        </div>

        <div className="hero-panel" aria-label="Template structure">
          <div className="code-card">
            <div className="code-card-head">template structure</div>
            <pre>{`app/
  api/auth/[...anyoauth]  # managed login + logout
  api/projects/           # project REST + API keys
  dashboard/              # users, projects, keys
  page.tsx                # landing + sign in
lib/
  auth.mjs                # AnyOAuth handler
  db.mjs                  # D1 queries
migrations/0001_init.sql
wrangler.jsonc            # Worker + D1 binding`}</pre>
          </div>
        </div>
      </main>

      <section className="features">
        <div className="feature-grid">
          <article className="feature-card">
            <h2>AnyOAuth sign-in</h2>
            <p>
              Google and GitHub login through one managed handler. Sessions are encrypted HttpOnly
              cookies, so there is no session store to run.
            </p>
          </article>
          <article className="feature-card">
            <h2>Users &amp; projects</h2>
            <p>
              Every login upserts a user keyed by <code>profile.subject</code>. Users can create,
              edit and delete their own projects from the dashboard.
            </p>
          </article>
          <article className="feature-card">
            <h2>API keys on D1</h2>
            <p>
              Create project keys from the UI. Only a SHA-256 hash is stored — the raw key is shown
              once, and can be revoked at any time.
            </p>
          </article>
        </div>
      </section>

      <footer className="landing-footer">
        <span>Built with</span>
        <a href="https://anyoauth.com" target="_blank" rel="noreferrer">
          AnyOAuth
        </a>
        <span>·</span>
        <a href="https://anyoauth.com/docs/" target="_blank" rel="noreferrer">
          Docs
        </a>
        <span>·</span>
        <Link href="/dashboard">Open dashboard</Link>
      </footer>
    </div>
  );
}
