'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

interface ProjectSettingsProps {
  project: {
    id: string;
    name: string;
    description: string;
  };
}

export function ProjectSettings({ project }: ProjectSettingsProps) {
  const router = useRouter();
  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description);
  const [pending, setPending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setSaved(false);
    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description }),
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) throw new Error(data.message || 'Could not save the project.');
      setSaved(true);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not save the project.');
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${project.name}" and its API keys? This cannot be undone.`)) return;
    setDeleting(true);
    setError('');
    try {
      const response = await fetch(`/api/projects/${project.id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not delete the project.');
      router.push('/dashboard/projects');
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the project.');
      setDeleting(false);
    }
  }

  return (
    <form className="panel form-panel" onSubmit={save}>
      <div className="panel-header" style={{ marginBottom: 0 }}>
        <h2>Project settings</h2>
      </div>
      <div className="field">
        <label htmlFor="project-name">Name</label>
        <input id="project-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
      </div>
      <div className="field">
        <label htmlFor="project-description">Description</label>
        <textarea
          id="project-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={500}
        />
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      {saved && <p className="muted" role="status">Saved.</p>}
      <div className="form-actions" style={{ justifyContent: 'space-between' }}>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save changes'}
        </button>
        <button className="btn btn-danger" type="button" onClick={remove} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete project'}
        </button>
      </div>
    </form>
  );
}
