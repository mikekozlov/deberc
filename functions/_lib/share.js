let tableReady = false;
export async function ensureShares(env) {
  if (tableReady) return;
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS share_links (
    name TEXT PRIMARY KEY, code TEXT NOT NULL, created_at TEXT NOT NULL)`).run();
  tableReady = true;
}

export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function readCode(env, name) {
  const row = await env.DB.prepare('SELECT code FROM share_links WHERE name = ?').bind(name).first();
  return row ? row.code : null;
}

export async function nameByCode(env, code) {
  const row = await env.DB.prepare('SELECT name FROM share_links WHERE code = ?').bind(code).first();
  return row ? row.name : null;
}

/* только то, что нужно графику Эло: поля перечислены явно, новое поле журнала сюда само не попадёт */
export function eloView(doc) {
  const games = (Array.isArray(doc.games) ? doc.games : []).filter(g => g.status === 'finished');
  const ids = [...new Set(games.flatMap(g => g.teams.flat()))];
  const names = new Map((Array.isArray(doc.players) ? doc.players : []).map(p => [p.id, p.name]));
  const alias = new Map(ids.map((id, i) => [id, 'p' + i]));
  return {
    players: ids.map(id => ({ id: alias.get(id), name: String(names.get(id) ?? '?') })),
    games: games.map(g => ({
      status: 'finished',
      finishedAt: g.finishedAt,
      winnerTeam: g.winnerTeam,
      teams: g.teams.map(t => t.map(id => alias.get(id)))
    }))
  };
}
