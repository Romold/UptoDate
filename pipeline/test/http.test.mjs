import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PoliteClient, FetchError } from '../lib/http.mjs';

/** A local server with a robots.txt; records every request it sees. */
async function server(routes) {
  const seen = [];
  const srv = http.createServer((req, res) => {
    seen.push({ path: req.url, ua: req.headers['user-agent'] });
    const r = routes[req.url];
    if (!r) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(r.status || 200, r.headers || { 'content-type': 'text/plain' });
    res.end(r.body || '');
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = `http://127.0.0.1:${srv.address().port}`;
  return { base, seen, close: () => new Promise((ok) => srv.close(ok)) };
}

const client = (o = {}) => {
  const waits = [];
  const c = new PoliteClient({ userAgent: 'UptoDateBot/1.0', botName: 'UptoDateBot', minDelayMs: 50, timeoutMs: 2000, sleep: async (ms) => { waits.push(ms); }, ...o });
  return { c, waits };
};

test('robots.txt is respected, including on redirects', async () => {
  const all = await server({
    '/robots.txt': { body: 'User-agent: *\nDisallow: /private/' },
    '/ok': { body: 'hello' },
    '/to-private': { status: 302, headers: { location: '/private/x' } },
    '/private/x': { body: 'secret' }
  });
  // A group for this bot by name replaces the * group (RFC 9309), with its own Crawl-delay.
  const named = await server({ '/robots.txt': { body: 'User-agent: *\nDisallow:\n\nUser-agent: UptoDateBot\nDisallow: /no-bots/\nCrawl-delay: 2' }, '/ok': { body: 'hi' } });
  try {
    const { c, waits } = client();
    assert.equal((await c.get(all.base + '/ok')).text, 'hello');
    await assert.rejects(c.get(all.base + '/private/x'), (e) => e instanceof FetchError && e.reason === 'robots');
    await assert.rejects(c.get(all.base + '/to-private'), (e) => e.reason === 'robots');
    await assert.rejects(c.get(named.base + '/no-bots/page'), (e) => e.reason === 'robots');
    await c.get(named.base + '/ok');
    await c.get(named.base + '/ok');
    for (const s of [all, named]) {
      assert.ok(!s.seen.some((r) => r.path.startsWith('/private/') || r.path.startsWith('/no-bots/')), 'disallowed paths are never requested');
      assert.ok(s.seen.every((r) => r.ua === 'UptoDateBot/1.0'), 'every request carries the bot user agent');
      assert.equal(s.seen.filter((r) => r.path === '/robots.txt').length, 1, 'robots.txt is read once per run');
    }
    assert.ok(waits.some((ms) => ms > 1000), 'the Crawl-delay of 2 s is used for pacing');
  } finally { await all.close(); await named.close(); }
});

test('a robots.txt that errors means stay away; a missing one means go ahead', async () => {
  const broken = await server({ '/robots.txt': { status: 503, body: 'down' }, '/page': { body: 'x' } });
  const missing = await server({ '/page': { body: 'x' } });
  try {
    await assert.rejects(client().c.get(broken.base + '/page'), (e) => e.reason === 'robots');
    assert.ok(!broken.seen.some((r) => r.path === '/page'));
    assert.equal((await client().c.get(missing.base + '/page')).text, 'x');
  } finally { await broken.close(); await missing.close(); }
});

test('blocks are not worked around', async () => {
  const s = await server({ '/robots.txt': { body: '' }, '/blocked': { status: 403, body: 'no' }, '/big': { body: 'x'.repeat(5000) } });
  try {
    const { c } = client({ maxBytes: 1000 });
    await assert.rejects(c.get(s.base + '/blocked'), (e) => e.status === 403);
    assert.equal(s.seen.filter((r) => r.path === '/blocked').length, 1, 'a 403 is not retried');
    await assert.rejects(c.get(s.base + '/big'), (e) => e.reason === 'too-large');
  } finally { await s.close(); }
});
