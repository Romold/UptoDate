/*
 * A whole tracker run on made-up feeds: three sources (one of them failing),
 * a model stand-in that answers per article, and every file written to a
 * temporary folder. Then a second run on the same feeds, which must change
 * nothing, and a rebuild with a hand correction.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { main } from '../run.mjs';
import { wpFeed, newsSitemap, articlePage, fakeClient, tmpDir, company, round } from './helpers.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const NOW = new Date('2026-12-10T08:00:00Z');

const FEEDS = {
  'https://www.eu-startups.com/category/fundin/feed/': wpFeed([
    { title: 'Lumora raises €4 million to map urban heat', link: 'https://www.eu-startups.com/2026/12/lumora/', date: '2026-12-08', categories: ['Funding', 'Portugal'],
      html: '<p>Lisbon-based <a href="https://lumora.example/">Lumora</a> has raised €4 million in a Seed round led by Harbour Example Ventures.</p>' },
    { title: 'Faraway raises $20 million', link: 'https://www.eu-startups.com/2026/12/faraway/', date: '2026-12-09', categories: ['Funding'],
      html: '<p>Faraway, based in Austin, Texas, has raised $20 million.</p>' },
    { title: 'Members: the week in funding', link: 'https://www.eu-startups.com/2026/12/club/', date: '2026-12-09', categories: ['CLUB'],
      html: '<p>This content is visible for CLUB members only.</p>' },
    { title: 'Oldco raises €2 million', link: 'https://www.eu-startups.com/2026/11/oldco/', date: '2026-11-01', categories: ['Funding'], html: '<p>Old story.</p>' }
  ]),
  'https://tech.eu/sitemap/news.xml': newsSitemap([
    { title: 'Lumora bags €4M Seed for street-level heat data', link: 'https://tech.eu/2026/12/09/lumora-bags-4m/', date: '2026-12-09', keywords: 'Funding' },
    { title: 'A podcast about cities', link: 'https://tech.eu/2026/12/09/podcast/', date: '2026-12-09', keywords: 'Podcast' }
  ]),
  'https://tech.eu/2026/12/09/lumora-bags-4m/': articlePage('Lumora bags €4M Seed', [
    'Portuguese climate startup Lumora has closed a four million euro seed round. Harbour Example Ventures led it, joined by Second Example Fund.',
    'The money pays for more sensors and a bigger data team in Lisbon. '.repeat(6)
  ], ['https://lumora.example/']),
  'https://siliconcanals.com/feed/': Object.assign(new Error('HTTP 403'), { status: 403, reason: 'http' })
};

const ANSWERS = {
  'https://www.eu-startups.com/2026/12/lumora/': { deals: [{ kind: 'funding', debut_launch: false, company: company({ name: 'Lumora', website: 'https://lumora.example/' }), round: round() }] },
  'https://www.eu-startups.com/2026/12/faraway/': { deals: [{ kind: 'funding', debut_launch: false, company: company({ name: 'Faraway', hq_city: 'Austin', hq_country: 'US' }), round: round({ amount_millions: 20, currency: 'USD' }) }] },
  'https://tech.eu/2026/12/09/lumora-bags-4m/': { deals: [{ kind: 'funding', debut_launch: false, company: company({ name: 'Lumora', website: 'https://lumora.example/' }),
    round: round({ investors: [{ name: 'Harbour Example Ventures', lead: true, type: 'VC firm', city: null, country: null }, { name: 'Second Example Fund', lead: false, type: 'VC firm', city: null, country: null }] }) }] }
};

function setup() {
  const dir = tmpDir('run');
  const paths = {
    tracker: path.join(dir, 'data/tracker.json'), lastRun: path.join(dir, 'data/last-run.json'), overrides: path.join(dir, 'data/overrides.json'),
    dataJs: path.join(dir, 'data.js'), images: path.join(dir, 'img')
  };
  const asked = [];
  const ask = async (kind, item) => {
    asked.push(item.url);
    return ANSWERS[item.url] ? { ok: true, json: ANSWERS[item.url], usage: { input_tokens: 1000, output_tokens: 200 } } : { ok: false, reason: 'no answer' };
  };
  const run = (argv = []) => main(['--sources', 'eu-startups-funding,tech-eu,silicon-canals', '--no-images', ...argv], { ANTHROPIC_API_KEY: 'test-key' },
    { paths, now: NOW, client: fakeClient(FEEDS), ask, quiet: true });
  const data = () => { const sandbox = { window: {} }; vm.runInNewContext(fs.readFileSync(paths.dataJs, 'utf8'), sandbox); return JSON.parse(JSON.stringify(sandbox.window.UPTODATE_DATA)); };
  return { dir, paths, asked, run, data };
}

test('a daily run finds, filters and merges rounds, and a second run changes nothing', async () => {
  const t = setup();
  assert.equal(await t.run(), 0);

  const d = t.data();
  assert.equal(d.live, true);
  assert.deepEqual(d.startups.map((s) => s.name), ['Lumora']);
  const lumora = d.startups[0];
  assert.equal(lumora.city, 'Lisbon');
  assert.equal(lumora.website, 'https://lumora.example/');
  assert.equal(lumora.rounds.length, 1, 'two reports of one round are one entry');
  const [stage, amount, date, investors, meta] = lumora.rounds[0];
  assert.deepEqual([stage, amount, date, meta.currency], ['Seed', 4, '2026-12-08', 'EUR']);
  assert.deepEqual(investors, ['harbour-example-ventures', 'second-example-fund']);
  assert.deepEqual(meta.sources.map((s) => s[0]), ['EU-Startups', 'Tech.eu']);

  const summary = JSON.parse(fs.readFileSync(t.paths.lastRun, 'utf8'));
  assert.deepEqual(summary.sources.map((s) => [s.id, s.ok]), [['eu-startups-funding', true], ['tech-eu', true], ['silicon-canals', false]], 'a failing source is logged and skipped');
  assert.deepEqual([summary.startups.new, summary.rounds.new, summary.rounds.merged], [1, 1, 1]);
  assert.deepEqual(summary.dropped.map((x) => x.name), ['Faraway']);
  assert.equal(t.asked.length, 3, 'only the three funding stories went to the model');

  const tracker = JSON.parse(fs.readFileSync(t.paths.tracker, 'utf8'));
  assert.match(tracker.seen['https://www.eu-startups.com/2026/12/club/'].result, /members-only/);
  assert.equal(tracker.seen['https://www.eu-startups.com/2026/11/oldco/'], undefined, 'old items are not marked, so a backfill can still read them');

  // The site's own checker accepts the generated file.
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/check.js'), t.paths.dataJs], { stdio: 'pipe' });

  // Same feeds again: nothing is sent to the model and the data stays the same.
  const before = fs.readFileSync(t.paths.dataJs, 'utf8');
  assert.equal(await t.run(), 0);
  assert.equal(t.asked.length, 3);
  assert.equal(fs.readFileSync(t.paths.dataJs, 'utf8'), before);
});

test('hand corrections in overrides.json are applied on a rebuild', async () => {
  const t = setup();
  await t.run();
  fs.writeFileSync(t.paths.overrides, JSON.stringify({ startups: { lumora: { tagline: 'Corrected by hand', website: null } } }));
  assert.equal(await main(['--regenerate'], {}, { paths: t.paths, quiet: true }), 0);
  assert.equal(t.data().startups[0].tagline, 'Corrected by hand');
  assert.equal('website' in t.data().startups[0], false, 'null removes a field');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/check.js'), t.paths.dataJs], { stdio: 'pipe' });
  fs.writeFileSync(t.paths.overrides, JSON.stringify({ hide: ['lumora'], add: { startups: [], investors: [] } }));
  const before = fs.readFileSync(t.paths.dataJs, 'utf8');
  await main(['--regenerate'], {}, { paths: t.paths, quiet: true });
  assert.equal(fs.readFileSync(t.paths.dataJs, 'utf8'), before, 'with nothing left to show, data.js is left alone');
});

test('on GitHub Actions without an API key the run stops before fetching anything', async () => {
  const t = setup();
  const client = fakeClient(FEEDS);
  const errors = [];
  const orig = console.error;
  console.error = (m) => errors.push(m);
  try {
    assert.equal(await main([], { GITHUB_ACTIONS: 'true' }, { paths: t.paths, client, quiet: true }), 1);
  } finally { console.error = orig; }
  assert.equal(client.requests, 0);
  assert.match(errors.join(' '), /ANTHROPIC_API_KEY/);
});
