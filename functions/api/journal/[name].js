import { json, ensureTable, readDoc, guard } from '../../_lib/journal.js';

const MAX_BODY = 4 * 1024 * 1024;

export async function onRequestGet(context) {
  const denied = await guard(context);
  if (denied) return denied;
  await ensureTable(context.env);
  return json(200, await readDoc(context.env, context.params.name));
}

export async function onRequestPut(context) {
  const denied = await guard(context);
  if (denied) return denied;
  const { request, env, params } = context;
  await ensureTable(env);
  if (Number(request.headers.get('content-length') || 0) > MAX_BODY) return json(413, { error: 'bad body length' });
  let incoming;
  try {
    incoming = await request.json();
  } catch {
    return json(400, { error: 'not json' });
  }
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) return json(400, { error: 'not an object' });
  const current = await readDoc(env, params.name);
  if (String(incoming.updatedAt || '') < String(current.updatedAt || '')) return json(409, current);
  await env.DB
    .prepare(`INSERT INTO journal (name, updated_at, doc) VALUES (?, ?, ?)
              ON CONFLICT(name) DO UPDATE SET updated_at = excluded.updated_at, doc = excluded.doc`)
    .bind(params.name, String(incoming.updatedAt || ''), JSON.stringify(incoming))
    .run();
  return json(200, { ok: true });
}