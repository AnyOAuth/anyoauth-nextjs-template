import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ApiKeysPanel } from '@/components/api-keys-panel';
import { ProjectSettings } from '@/components/project-settings';
import { ensureUserId, getProjectForOwner, listApiKeys } from '@/lib/db.mjs';
import { formatDate } from '@/lib/format';
import { requireProfile } from '@/lib/session';

export const dynamic = 'force-dynamic';

interface ProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const profile = await requireProfile();
  const userId = await ensureUserId(profile);
  const { id } = await params;
  const project = await getProjectForOwner(userId, id);
  if (!project) notFound();
  const keys = await listApiKeys(project.id);

  return (
    <>
      <Link className="breadcrumb" href="/dashboard/projects">
        ← All projects
      </Link>
      <header className="page-header">
        <div>
          <p className="eyebrow">Project</p>
          <h1>{project.name}</h1>
          <p className="muted">
            <span className="mono">/{project.slug}</span> · created {formatDate(project.createdAt)}
          </p>
        </div>
        <span className="badge">{project.activeApiKeys ?? 0} active keys</span>
      </header>

      <div className="stack">
        <section className="panel">
          <div className="panel-header">
            <h2>Overview</h2>
          </div>
          <div className="detail-grid">
            <div className="detail-item">
              <span>Project ID</span>
              <strong className="mono">{project.id}</strong>
            </div>
            <div className="detail-item">
              <span>Owner</span>
              <strong>{profile.name ?? profile.email ?? profile.subject}</strong>
            </div>
            <div className="detail-item">
              <span>Created</span>
              <strong>{formatDate(project.createdAt)}</strong>
            </div>
            <div className="detail-item">
              <span>Updated</span>
              <strong>{formatDate(project.updatedAt)}</strong>
            </div>
          </div>
          {project.description && (
            <p className="muted" style={{ marginTop: 14 }}>
              {project.description}
            </p>
          )}
        </section>

        <ApiKeysPanel projectId={project.id} initialKeys={keys} />
        <ProjectSettings project={{ id: project.id, name: project.name, description: project.description }} />
      </div>
    </>
  );
}
