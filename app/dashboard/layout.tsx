import type { ReactNode } from 'react';
import Link from 'next/link';
import { DashboardNav } from '@/components/dashboard-nav';
import { SignOutButton } from '@/components/sign-out-button';
import { initials } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const profile = await requireProfile();
  const displayName = profile.name ?? profile.username ?? profile.email ?? 'Account';
  const handle = profile.username ? `@${profile.username}` : profile.email ?? profile.provider;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <Link href="/dashboard" className="sidebar-brand">
          <span className="brand-mark">AO</span>
          <span>AnyOAuth Starter</span>
        </Link>
        <div className="sidebar-links">
          <a className="btn btn-primary btn-small" href="https://anyoauth.com" target="_blank" rel="noreferrer">
            AnyOAuth
          </a>
          <a className="btn btn-secondary btn-small" href="https://anyoauth.com/docs/" target="_blank" rel="noreferrer">
            Docs
          </a>
        </div>
        <DashboardNav />
        <div className="sidebar-footer">
          <div className="user-chip">
            {profile.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="avatar" src={profile.avatarUrl} alt="" />
            ) : (
              <span className="avatar avatar-fallback">{initials(displayName)}</span>
            )}
            <div className="user-chip-text">
              <strong>{displayName}</strong>
              <span>{handle}</span>
            </div>
          </div>
          <SignOutButton />
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
