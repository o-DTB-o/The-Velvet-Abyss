const sections = new Set(['priority', 'pending', 'backlog', 'constraint', 'test', 'decision', 'reference']);
const areas = new Set(['Game logic', 'Screen design', 'Slot animation', 'Mini-game balance', 'Shop & mobile']);
const screens = new Set(['Title screen', 'Casino floor', 'Deck & Contracts', 'Slots & Paytable', 'Plinko', 'Wheel', 'Blackjack', 'Crash', 'Mines', 'Hi-Lo', 'Roulette', 'Black Market', 'Bonus round', 'Game over']);
const stages = ['Proposal', 'In review', 'Approved', 'Implemented'];
const testStages = ['Not run', 'Pass', 'Fail', 'Blocked'];
const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const maxImage = 5 * 1024 * 1024;
const idPattern = /^[a-z0-9-]{1,64}$/;
const baseHeaders = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' };
const dashboardPolicy = "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'";
const gamePolicy = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: 'self'; media-src data: blob: 'self'; frame-ancestors 'self'; base-uri 'none'";

function json(body, status = 200) {
  return Response.json(body, { status, headers: { ...baseHeaders, 'Cache-Control': 'no-store' } });
}

function validateEntry(value) {
  if (!value || !sections.has(value.section) || !areas.has(value.area)) return null;
  const choices = value.section === 'test' ? testStages : stages;
  if (!choices.includes(value.status)) return null;
  const limits = { title: 120, notes: 6000, review: 4000, build: 100, date: 10, viewport: 100, link: 1500 };
  if (value.screen && !screens.has(value.screen)) return null;
  const entry = { section: value.section, area: value.area, status: value.status, screen: value.screen || '' };
  for (const [key, limit] of Object.entries(limits)) {
    entry[key] = typeof value[key] === 'string' ? value[key].trim() : '';
    if (entry[key].length > limit) return null;
  }
  if (!entry.title || (entry.date && !/^\d{4}-\d{2}-\d{2}$/.test(entry.date))) return null;
  if (entry.link) {
    try { if (!['http:', 'https:'].includes(new URL(entry.link).protocol)) return null; }
    catch { return null; }
  }
  return entry;
}

async function readEntries(env) {
  const result = await env.DB.prepare('SELECT * FROM journal_entries').all();
  const entries = new Map(initialEntries.map(entry => [entry.id, { build: 'V14', ...entry, revision: 0 }]));
  for (const row of result.results) {
    if (row.deleted) entries.delete(row.id);
    else entries.set(row.id, { ...JSON.parse(row.payload), id: row.id, revision: row.revision, updatedAt: row.updated_at });
  }
  return json([...entries.values()]);
}

async function mutate(request, env, id) {
  if (!idPattern.test(id)) return json({ error: 'Invalid entry ID.' }, 400);
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || request.headers.get('Sec-Fetch-Site') === 'same-site') {
    return json({ error: 'Open the workspace to make edits.' }, 403);
  }
  if (Number(request.headers.get('Content-Length')) > maxImage + 65536) return json({ error: 'Image must be 5 MB or smaller.' }, 413);
  const current = await env.DB.prepare('SELECT * FROM journal_entries WHERE id = ?').bind(id).first();
  if (current?.deleted) return json({ error: 'This entry has been removed.' }, 409);
  const previous = current ? JSON.parse(current.payload) : initialEntries.find(entry => entry.id === id);
  const deleted = request.method === 'DELETE';
  let entry;
  let revision;
  let attachment;
  let newImage;
  try {
    if (deleted) {
      const data = await request.json();
      revision = data.revision;
      if (!previous) return json({ error: 'Entry not found.' }, 404);
      entry = {};
    } else {
      const form = await request.formData();
      const data = JSON.parse(form.get('entry'));
      revision = data.revision;
      entry = validateEntry(data);
      if (!entry) return json({ error: 'Check the entry fields and try again.' }, 400);
      attachment = form.get('image');
      if (attachment) {
        if (entry.section !== 'reference' || typeof attachment === 'string' || !imageTypes.has(attachment.type) || attachment.size > maxImage || !attachment.size) {
          return json({ error: 'Choose a PNG, JPEG, WebP or GIF image up to 5 MB.' }, 400);
        }
      }
      if (entry.section === 'reference' && !data.removeImage && previous?.image) entry.image = previous.image;
    }
  } catch {
    return json({ error: 'The entry could not be read.' }, 400);
  }
  if (revision !== (current?.revision ?? 0)) return json({ error: 'This entry changed in another tab. Refresh and try again.' }, 409);
  if (attachment) {
    newImage = crypto.randomUUID();
    await env.BUCKET.put(newImage, await attachment.arrayBuffer(), { httpMetadata: { contentType: attachment.type } });
    entry.image = newImage;
  }
  const stamp = new Date().toISOString();
  let committed = false;
  try {
    const result = current
      ? await env.DB.prepare('UPDATE journal_entries SET payload = ?, revision = revision + 1, updated_at = ?, deleted = ? WHERE id = ? AND revision = ?')
        .bind(JSON.stringify(entry), stamp, Number(deleted), id, revision).run()
      : await env.DB.prepare('INSERT INTO journal_entries (payload, updated_at, deleted, id) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
        .bind(JSON.stringify(entry), stamp, Number(deleted), id).run();
    committed = result.meta.changes === 1;
  } finally {
    if (!committed && newImage) await env.BUCKET.delete(newImage).catch(console.error);
  }
  if (!committed) return json({ error: 'This entry changed in another tab. Refresh and try again.' }, 409);
  if (previous?.image && previous.image !== entry.image) await env.BUCKET.delete(previous.image).catch(console.error);
  return json(deleted ? { id } : { ...entry, id, revision: revision + 1, updatedAt: stamp });
}

function decode(asset) {
  return Uint8Array.from(atob(asset.base64), char => char.charCodeAt(0));
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (['/api/build', '/game.html'].includes(pathname) && ['GET', 'HEAD'].includes(request.method)) {
        const playing = pathname === '/game.html';
        const { manifest, bytes, sync } = await resolveBuild(env, () => decode(assets['/game.html']), playing);
        if (!playing) return json({ version: manifest.version, title: manifest.title, sequence: manifest.sequence, sha256: manifest.sha256, sync });
        return new Response(request.method === 'HEAD' ? null : bytes, {
          headers: {
            ...baseHeaders, 'Content-Type': assets['/game.html'].type, 'Content-Security-Policy': gamePolicy,
            'Cache-Control': 'private, no-cache', 'X-Velvet-Build': manifest.version,
          },
        });
      }
      if (pathname === '/api/entries' && request.method === 'GET') return await readEntries(env);
      if (pathname.startsWith('/api/entries/') && ['PUT', 'DELETE'].includes(request.method)) {
        return await mutate(request, env, pathname.slice('/api/entries/'.length));
      }
      if (pathname.startsWith('/media/') && request.method === 'GET') {
        const id = pathname.slice('/media/'.length);
        if (!idPattern.test(id)) return json({ error: 'Image not found.' }, 404);
        const object = await env.BUCKET.get(id);
        if (!object || !imageTypes.has(object.httpMetadata?.contentType)) return json({ error: 'Image not found.' }, 404);
        return new Response(object.body, { headers: { ...baseHeaders, 'Content-Type': object.httpMetadata.contentType, 'Cache-Control': 'private, max-age=300' } });
      }
      const path = pathname === '/' ? '/index.html' : pathname;
      const asset = assets[path];
      if (!asset || !['GET', 'HEAD'].includes(request.method)) return json({ error: 'Page not found.' }, 404);
      const headers = { ...baseHeaders, 'Content-Type': asset.type, 'Cache-Control': 'private, no-cache' };
      if (asset.type.startsWith('text/html')) headers['Content-Security-Policy'] = dashboardPolicy;
      return new Response(request.method === 'HEAD' ? null : decode(asset), { headers });
    } catch (error) {
      console.error(error);
      return json({ error: 'The workspace could not reach its storage. Try again in a moment.' }, 503);
    }
  },
};
