import Link from 'next/link';
import { CreateProjectForm } from '@/components/create-project-form';
import { ensureUserId, listProjectsByOwner } from '@/lib/db.mjs';
import { formatDate } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage() {
  const profile = await requireProfile();
  const userId = await ensureUserId(profile);
  const projects = await listProjectsByOwner(userId);

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Projects</p>
          <h1>Projects</h1>
          <p className="muted">Projects owned by your account. Each project has its own API keys.</p>
        </div>
      </header>

      <div className="stack">
        <CreateProjectForm />

        <section className="panel">
          <div className="panel-header">
            <h2>Your projects</h2>
            <span className="badge">{projects.length}</span>
          </div>
          {projects.length === 0 ? (
            <div className="empty-state">No projects yet. Create your first one above.</div>
          ) : (
            <div className="project-list">
              {projects.map((project) => (
                <Link key={project.id} className="project-row" href={`/dashboard/projects/${project.id}`}>
                  <div>
                    <strong>{project.name}</strong>
                    <span>
                      <span className="mono">/{project.slug}</span>
                      {project.description ? ` · ${project.description}` : ''}
                    </span>
                  </div>
                  <span className="badge">
                    {project.activeApiKeys ?? 0} keys · {formatDate(project.updatedAt)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
