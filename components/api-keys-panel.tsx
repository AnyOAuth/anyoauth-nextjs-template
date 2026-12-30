'use client';

import { useState } from 'react';
import { formatDate } from '@/lib/format';

interface ApiKey {
  id: string;
  projectId: string;
  name: string;
  prefix: string;
  createdAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

interface ApiKeysPanelProps {
  projectId: string;
  initialKeys: ApiKey[];
}

export function ApiKeysPanel({ projectId, initialKeys }: ApiKeysPanelProps) {
  const [keys, setKeys] = useState<ApiKey[]>(initialKeys);
  const [name, setName] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [secret, setSecret] = useState('');
  const [copied, setCopied] = useState(false);

  async function createKey(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    setSecret('');
    setCopied(false);
    try {
      const response = await fetch(`/api/projects/${projectId}/keys`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      const data = (await response.json().catch(() => ({}))) as { apiKey?: ApiKey; secret?: string; message?: string };
      if (!response.ok || !data.apiKey || !data.secret) {
        throw new Error(data.message || 'Could not create the API key.');
      }
      setKeys((current) => [data.apiKey as ApiKey, ...current]);
      setSecret(data.secret);
      setName('');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not create the API key.');
    } finally {
      setPending(false);
    }
  }

  async function revokeKey(keyId: string) {
    setError('');
    try {
      const response = await fetch(`/api/projects/${projectId}/keys/${keyId}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Could not revoke the API key.');
      const now = new Date().toISOString();
      setKeys((current) => current.map((key) => (key.id === keyId ? { ...key, revokedAt: now } : key)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not revoke the API key.');
    }
  }

  async function copySecret() {
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <h2>API keys</h2>
      </div>
      <form className="inline-form" onSubmit={createKey}>
        <div className="field">
          <label htmlFor="key-name">New key name</label>
          <input
            id="key-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Production"
            maxLength={60}
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? 'Creating…' : 'Create key'}
        </button>
      </form>
      {error && <p className="error-text" style={{ marginTop: 10 }} role="alert">{error}</p>}
      {secret && (
        <div className="secret-reveal" style={{ marginTop: 14 }}>
          <strong>Copy this key now. It will not be shown again.</strong>
          <code>{secret}</code>
          <div className="form-actions">
            <button className="btn btn-secondary btn-small" type="button" onClick={copySecret}>
              {copied ? 'Copied' : 'Copy key'}
            </button>
            <button className="btn btn-ghost btn-small" type="button" onClick={() => setSecret('')}>
              Dismiss
            </button>
          </div>
        </div>
      )}
      <div style={{ marginTop: 18 }}>
        {keys.length === 0 ? (
          <div className="empty-state">No API keys yet. Create one for this project.</div>
        ) : (
          keys.map((key) => (
            <div className="key-row" key={key.id}>
              <div className="key-meta">
                <strong>
                  {key.name}{' '}
                  {key.revokedAt ? (
                    <span className="badge badge-danger">Revoked</span>
                  ) : (
                    <span className="badge badge-success">Active</span>
                  )}
                </strong>
                <span>
                  <span className="mono">{key.prefix}…</span> · created {formatDate(key.createdAt)}
                </span>
              </div>
              {!key.revokedAt && (
                <button className="btn btn-secondary btn-small" type="button" onClick={() => revokeKey(key.id)}>
                  Revoke
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </section>
  );
}
