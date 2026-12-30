import { SignOutButton } from '@/components/sign-out-button';
import { initials } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const profile = await requireProfile();
  const displayName = profile.name ?? profile.username ?? profile.email ?? 'Account';

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Settings</p>
          <h1>Account</h1>
          <p className="muted">Your AnyOAuth profile and session details.</p>
        </div>
        <SignOutButton />
      </header>

      <div className="stack">
        <section className="panel">
          <div className="profile-card">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="avatar avatar-lg" src={profile.avatarUrl} alt="" />
            ) : (
              <span className="avatar avatar-lg avatar-fallback">{initials(displayName)}</span>
            )}
            <div>
              <h2>{displayName}</h2>
              <p className="muted">
                {profile.email ?? 'No email returned by provider'}
                {profile.username ? ` · @${profile.username}` : ''}
              </p>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Profile</h2>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <span>Provider</span>
              <strong>
                <span className="badge badge-provider">{profile.provider}</span>
              </strong>
            </div>
            <div className="detail-item">
              <span>Email verified</span>
              <strong>{profile.emailVerified ? 'Yes' : 'No'}</strong>
            </div>
            <div className="detail-item">
              <span>AnyOAuth subject</span>
              <strong className="mono">{profile.subject}</strong>
            </div>
            <div className="detail-item">
              <span>Provider subject</span>
              <strong className="mono">{profile.providerSubject}</strong>
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Session</h2>
          </div>
          <p className="muted" style={{ fontSize: 14 }}>
            This app uses the managed AnyOAuth session: an encrypted HttpOnly cookie bound to the
            project, origin and auth path. Signing out clears the cookie. The template maps each
            profile to a row in D1 by <code>profile.subject</code>.
          </p>
        </section>
      </div>
    </>
  );
}
