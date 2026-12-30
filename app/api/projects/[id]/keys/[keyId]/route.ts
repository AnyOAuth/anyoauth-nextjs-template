import { NextResponse } from 'next/server';
import { apiUser } from '@/lib/api';
import { getProjectForOwner, revokeApiKey } from '@/lib/db.mjs';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string; keyId: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await apiUser(request);
  if (auth.response) return auth.response;
  const { id, keyId } = await context.params;
  const project = await getProjectForOwner(auth.userId, id);
  if (!project) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const revoked = await revokeApiKey(project.id, keyId);
  if (!revoked) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  return NextResponse.json({ revoked: true });
}
