import { listUsers } from '@/lib/db.mjs';
import { formatDate, initials } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const profile = await requireProfile();
  const users = await listUsers(200);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Users</p>
          <h1>Users</h1>
          <p className="muted">Accounts created automatically on their first AnyOAuth sign-in, keyed by profile subject.</p>
        </div>
      </header>

      <section className="panel">
        {users.length === 0 ? (
          <div className="empty-state">No users have signed in yet.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th>
                  <th>Provider</th>
                  <th>Email</th>
                  <th>Joined</th>
                  <th>Last seen</th>
                  <th>Logins</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => {
                  const name = user.name ?? user.username ?? user.email ?? 'User';
                  const isYou = user.subject === profile.subject;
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
                            <strong>
                              {name} {isYou && <span className="badge badge-provider">You</span>}
                            </strong>
                            <span>{user.username ? `@${user.username}` : user.subject.slice(0, 18)}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-provider">{user.provider}</span>
                      </td>
                      <td>
                        {user.email ?? '—'}
                        {user.emailVerified && user.email ? ' ✓' : ''}
                      </td>
                      <td>{formatDate(user.createdAt)}</td>
                      <td>{formatDate(user.lastSeenAt)}</td>
                      <td>{user.loginCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
