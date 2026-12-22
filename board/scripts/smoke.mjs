// Post-deploy smoke test (no dependencies, read-only GETs only):  npm run smoke -- https://board.shutterpixsgallery.site
const base = (process.argv[2] || process.env.SMOKE_URL || '').replace(/\/$/, '');
if (!/^https?:\/\//.test(base)) { console.error('usage: npm run smoke -- https://your-site'); process.exit(2); }
const host = new URL(base).host;
let bad = 0;
const check = (name, ok, hint = '') => { if (!ok) bad++; console.log(`${ok ? '  ok ' : ' FAIL'}  ${name}${ok ? '' : hint ? `  -> ${hint}` : ''}`); };
const get = async (p, init = {}) => { try { const r = await fetch(base + p, { redirect: 'manual', signal: AbortSignal.timeout(20000), ...init }); return { r, t: await r.text() }; } catch (e) { return { r: { status: 0, headers: new Headers() }, t: '', e: String(e) }; } };

console.log(`Smoke test: ${base}\n`);
let x = await get('/api/health'); check('health: app reachable and database connected', x.r.status === 200 && x.t.includes('"ok":true'), x.r.status === 503 ? 'database unreachable' : `status ${x.r.status}${x.e ? ' ' + x.e : ''}`);
for (const [p, label] of [['/', 'home'], ['/pricing', 'pricing'], ['/gallery', 'gallery'], ['/booking', 'booking form'], ['/booking/calendar', 'calendar'], ['/wedding', 'wedding planner'], ['/invitations', 'invitations (redirects to login)']]) {
  x = await get(p); check(`${label} ${p}`, [200, 307, 308].includes(x.r.status), x.r.status === 404 ? 'stale build? run npm run build and restart' : x.r.status === 500 ? 'server error: check the app log and that db:migrate was run' : `status ${x.r.status}`);
}
x = await get('/sitemap.xml'); const locs = [...x.t.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
check('sitemap.xml lists pages on this host', x.r.status === 200 && locs.length > 3 && locs.every((l) => new URL(l).host === host), `found ${locs[0] ?? 'nothing'} — set NEXT_PUBLIC_SITE_URL=${base} in .env.local and rebuild`);
x = await get('/robots.txt'); check('robots.txt points to this host', x.r.status === 200 && x.t.includes(`${host}/sitemap.xml`) && /Disallow: \/admin/.test(x.t), 'wrong host or missing admin Disallow');
x = await get('/'); const og = (x.t.match(/property="og:image" content="([^"]+)"/) || [])[1] || '';
check('share preview image (og:image) is absolute on this host', og !== '' && new URL(og).host === host, og ? `got ${og}` : 'missing og:image');
if (og) { const img = await get(new URL(og).pathname); check('og:image file loads', img.r.status === 200, `status ${img.r.status}`); }
x = await get('/this-page-does-not-exist-xyz'); check('unknown URL gives branded 404', x.r.status === 404 && x.t.includes('ไม่พบหน้านี้'), `status ${x.r.status} — older build without the Thai 404 page`);
x = await get('/gallery/99999999999999999999'); check('oversized id gives 404 (not 500)', x.r.status === 404, `status ${x.r.status}`);
x = await get('/admin'); check('/admin hidden from visitors (404)', x.r.status === 404, `status ${x.r.status} — must not be reachable without admin login`);
x = await get('/booking/admin/export?year=2026'); check('CSV export blocked for visitors', x.r.status === 404, `status ${x.r.status}`);
x = await get('/api/cron/digest', { method: 'POST' }); check('digest endpoint rejects unauthenticated calls', [401, 503].includes(x.r.status), `status ${x.r.status}`);
x = await get('/api/line/webhook', { method: 'POST', body: '{"events":[]}', headers: { 'content-type': 'application/json' } }); check('LINE webhook rejects unsigned requests', [401, 503].includes(x.r.status), `status ${x.r.status}`);
x = await get('/'); check('no localhost URLs leaked into the home page', !/localhost:\d+/.test(x.t) || host.startsWith('localhost'), 'set NEXT_PUBLIC_SITE_URL and rebuild');
console.log(`\n${bad ? `${bad} check(s) failed` : 'All checks passed'}`); process.exit(bad ? 1 : 0);
