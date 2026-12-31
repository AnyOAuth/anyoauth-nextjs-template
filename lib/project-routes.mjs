/**
 * Project and API-key route handlers, free of Next.js runtime imports so they can
 * be tested against an in-memory D1 stand-in. The App Router files in
 * app/api/projects/ are thin bindings to these handlers.
 */

const json = (data, init) => Response.json(data, init);

function validationError(error, fallback) {
  return json(
    { error: 'validation_error', message: error instanceof Error ? error.message : fallback },
    { status: 400 },
  );
}

async function readJson(request) {
  try {
    return { ok: true, body: await request.json() };
  } catch {
    return { ok: false };
  }
}

async function paramsOf(context) {
  return (await context?.params) ?? {};
}

export function createProjectRoutes({ authenticate, db }) {
  async function guard(request) {
    const auth = await authenticate(request);
    if (auth.response) return { response: auth.response };
    return { userId: auth.userId };
  }

  return {
    async listProjects(request) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const projects = await db.listProjectsByOwner(auth.userId);
      return json({ projects });
    },

    async createProject(request) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const parsed = await readJson(request);
      if (!parsed.ok) return json({ error: 'invalid_json' }, { status: 400 });
      try {
        const project = await db.createProject(auth.userId, parsed.body ?? {});
        return json({ project }, { status: 201 });
      } catch (error) {
        return validationError(error, 'Invalid project.');
      }
    },

    async getProject(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id } = await paramsOf(context);
      const project = await db.getProjectForOwner(auth.userId, id);
      if (!project) return json({ error: 'not_found' }, { status: 404 });
      return json({ project, apiKeys: await db.listApiKeys(project.id) });
    },

    async updateProject(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id } = await paramsOf(context);
      const parsed = await readJson(request);
      if (!parsed.ok) return json({ error: 'invalid_json' }, { status: 400 });
      try {
        const project = await db.updateProject(auth.userId, id, parsed.body ?? {});
        if (!project) return json({ error: 'not_found' }, { status: 404 });
        return json({ project });
      } catch (error) {
        return validationError(error, 'Invalid project.');
      }
    },

    async deleteProject(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id } = await paramsOf(context);
      const removed = await db.deleteProject(auth.userId, id);
      if (!removed) return json({ error: 'not_found' }, { status: 404 });
      return json({ deleted: true });
    },

    async listProjectKeys(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id } = await paramsOf(context);
      const project = await db.getProjectForOwner(auth.userId, id);
      if (!project) return json({ error: 'not_found' }, { status: 404 });
      return json({ apiKeys: await db.listApiKeys(project.id) });
    },

    async createProjectKey(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id } = await paramsOf(context);
      const project = await db.getProjectForOwner(auth.userId, id);
      if (!project) return json({ error: 'not_found' }, { status: 404 });

      let body = {};
      try {
        body = (await request.json()) ?? {};
      } catch {
        body = {};
      }

      try {
        const result = await db.createApiKey(project.id, body?.name);
        return json(result, { status: 201 });
      } catch (error) {
        return validationError(error, 'Invalid key.');
      }
    },

    async revokeProjectKey(request, context) {
      const auth = await guard(request);
      if (auth.response) return auth.response;
      const { id, keyId } = await paramsOf(context);
      const project = await db.getProjectForOwner(auth.userId, id);
      if (!project) return json({ error: 'not_found' }, { status: 404 });
      const revoked = await db.revokeApiKey(project.id, keyId);
      if (!revoked) return json({ error: 'not_found' }, { status: 404 });
      return json({ revoked: true });
    },
  };
}
