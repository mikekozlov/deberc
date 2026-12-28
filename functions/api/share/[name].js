import { json, guard } from '../../_lib/journal.js';
import { ensureShares, readCode, newCode } from '../../_lib/share.js';

/* управление ссылкой на график Эло: только с парольной фразой журнала */
async function handle(context, action) {
  const denied = await guard(context);
  if (denied) return denied;
  const { env, params } = context;
  await ensureShares(env);
  if (action) await action(env, params.name);
  return json(200, { code: await readCode(env, params.name) });
}

export const onRequestGet = context => handle(context);

export const onRequestPost = context => handle(context, (env, name) => env.DB
  .prepare('INSERT INTO share_links (name, code, created_at) VALUES (?, ?, ?) ON CONFLICT(name) DO NOTHING')
  .bind(name, newCode(), new Date().toISOString())
  .run());

export const onRequestDelete = context => handle(context, (env, name) => env.DB
  .prepare('DELETE FROM share_links WHERE name = ?')
  .bind(name)
  .run());
