import { json, ensureTable, readDoc } from '../_lib/journal.js';
import { ensureShares, nameByCode, eloView } from '../_lib/share.js';

/* график Эло по коду из ссылки: только чтение и только нужные поля */
export async function onRequestGet({ request, env }) {
  const code = request.headers.get('x-share-code') || '';
  if (!/^[\w-]{20,64}$/.test(code)) return json(404, { error: 'unknown link' });
  await ensureShares(env);
  const name = await nameByCode(env, code);
  if (!name) return json(404, { error: 'unknown link' });
  await ensureTable(env);
  return json(200, eloView(await readDoc(env, name)));
}
