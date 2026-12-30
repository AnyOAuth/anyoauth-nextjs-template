import { NextResponse } from 'next/server';
import { apiUser } from '@/lib/api';
import { createApiKey, getProjectForOwner, listApiKeys } from '@/lib/db.mjs';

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
  return NextResponse.json({ apiKeys: await listApiKeys(project.id) });
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const { id } = await context.params;
  const project = await getProjectForOwner(auth.userId, id);
  if (!project) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  let body: { name?: string } = {};
  try {
    body = (await request.json()) as { name?: string };
  } catch {
    body = {};
  }

  try {
    const result = await createApiKey(project.id, body?.name);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: 'validation_error', message: error instanceof Error ? error.message : 'Invalid key.' },
      { status: 400 },
    );
  }
}
