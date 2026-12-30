import Link from 'next/link';
import { ensureUserId, getOverviewStats, listProjectsByOwner, listUsers } from '@/lib/db.mjs';
import { formatDate, initials } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const profile = await requireProfile();
  const userId = await ensureUserId(profile);
  const [stats, projects, users] = await Promise.all([
    getOverviewStats(),
    listProjectsByOwner(userId),
    listUsers(5),
  ]);
  const displayName = profile.name ?? profile.username ?? profile.email ?? 'there';

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Welcome back, {displayName}</h1>
          <p className="muted">A quick look at your template&apos;s users, projects and API keys.</p>
        </div>
        <Link className="btn btn-primary" href="/dashboard/projects">
          New project
        </Link>
      </header>

      <section className="stats-grid" aria-label="Workspace stats">
        <div className="stat-card">
          <span>Total users</span>
          <strong>{stats.users}</strong>
        </div>
        <div className="stat-card">
          <span>Total projects</span>
          <strong>{stats.projects}</strong>
        </div>
        <div className="stat-card">
          <span>Active API keys</span>
          <strong>{stats.activeApiKeys}</strong>
        </div>
        <div className="stat-card">
          <span>Your projects</span>
          <strong>{projects.length}</strong>
        </div>
      </section>

      <div className="two-col">
        <section className="panel">
          <div className="panel-header">
            <h2>Recent users</h2>
            <Link href="/dashboard/users">View all</Link>
          </div>
          {users.length === 0 ? (
            <div className="empty-state">No users yet. Sign in to create the first account.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Provider</th>
                    <th>Last seen</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const name = user.name ?? user.username ?? user.email ?? 'User';
                    return (
                      <tr key={user.id}>
                        <td>
                          <div className="cell-user">
                            {user.avatarUrl ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img className="avatar" src={user.avatarUrl} alt="" />
                            ) : (
                              <span className="avatar avatar-fallback">{initials(name)}</span>
                            )}
                            <div>
                              <strong>{name}</strong>
                              <span>{user.email ?? user.providerSubject}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-provider">{user.provider}</span>
                        </td>
                        <td>{formatDate(user.lastSeenAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Your projects</h2>
            <Link href="/dashboard/projects">Manage</Link>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state">
              No projects yet. <Link href="/dashboard/projects">Create your first project</Link>.
            </div>
          ) : (
            <div className="project-list">
              {projects.slice(0, 4).map((project) => (
                <Link key={project.id} className="project-row" href={`/dashboard/projects/${project.id}`}>
                  <div>
                    <strong>{project.name}</strong>
                    <span className="mono">/{project.slug}</span>
                  </div>
                  <span className="badge">{project.activeApiKeys ?? 0} keys</span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
