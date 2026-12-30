import { NextResponse } from 'next/server';
import { apiUser } from '@/lib/api';
import { deleteProject, getProjectForOwner, listApiKeys, updateProject } from '@/lib/db.mjs';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const project = await getProjectForOwner(auth.userId, id);
  if (!project) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ project, apiKeys: await listApiKeys(project.id) });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  try {
    const project = await updateProject(auth.userId, id, (body ?? {}) as { name?: string; description?: string });
    if (!project) return NextResponse.json({ error: 'not_found' }, { status: 404 });
    return NextResponse.json({ project });
  } catch (error) {
    return NextResponse.json(
      { error: 'validation_error', message: error instanceof Error ? error.message : 'Invalid project.' },
      { status: 400 },
    );
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const removed = await deleteProject(auth.userId, id);
  if (!removed) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ deleted: true });
}
