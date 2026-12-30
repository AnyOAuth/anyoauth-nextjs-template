import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="not-found">
      <h1>Not found</h1>
      <p className="muted">That page does not exist or you do not have access to it.</p>
      <p style={{ marginTop: 18 }}>
        <Link className="btn btn-primary" href="/dashboard">
          Back to dashboard
        </Link>
      </p>
    </main>
  );
}
