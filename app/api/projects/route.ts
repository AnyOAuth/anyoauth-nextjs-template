import { NextResponse } from 'next/server';
import { apiUser } from '@/lib/api';
import { createProject, listProjectsByOwner } from '@/lib/db.mjs';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const projects = await listProjectsByOwner(auth.userId);
  return NextResponse.json({ projects });
}

export async function POST(request: Request) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  try {
    const project = await createProject(auth.userId, (body ?? {}) as { name?: string; description?: string });
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'validation_error', message: error instanceof Error ? error.message : 'Invalid project.' },
      { status: 400 },
    );
  }
}
