import { apiUser } from '@/lib/api';
import * as db from '@/lib/db.mjs';
import { createProjectRoutes } from '@/lib/project-routes.mjs';

export const dynamic = 'force-dynamic';

const routes = createProjectRoutes({ authenticate: apiUser, db });

export const GET = routes.listProjectKeys;
export const POST = routes.createProjectKey;
