#!/usr/bin/env node
/*
 * Daily tracker run. Reads the European startup news feeds, extracts funding
 * rounds with the Claude API, merges them into data/tracker.json, captures
 * website images for new startups and regenerates assets/js/data.js.
 *
 *   node run.mjs                      normal daily run
 *   node run.mjs --backfill 4         also read 4 pages of the EU-Startups funding feed (first fill)
 *   node run.mjs --dry-run            fetch and extract, but write nothing
 *   node run.mjs --no-images          skip website screenshots
 *   node run.mjs --fixtures DIR       answer from recorded JSON instead of calling Claude (tests)
 *   node run.mjs --regenerate         only rebuild data.js from data/tracker.json
 *
 * Claude credentials: the ANTHROPIC_API_KEY secret on GitHub Actions. On your
 * own computer, `ant auth login` or an exported ANTHROPIC_API_KEY.
 * Optional: CRAWLER_CONTACT (URL or email shown in the User-Agent).
 */
import fs from 'node:fs';
import path from 'node:path';
import { SOURCES, LIMITS, PATHS, BOT_NAME, userAgent, MODEL } from './lib/config.mjs';
import { loadTracker, saveTracker, mergeDeal, pruneSeen } from './lib/store.mjs';
import { loadRates } from './lib/fx.mjs';
import { buildData, renderDataJs, loadOverrides } from './lib/generate.mjs';
import { isoDate } from './lib/text.mjs';
// The modules that fetch, call Claude or drive a browser are loaded only for a real run,
// so `--regenerate` works without `npm ci`.

function parseArgs(argv) {
  const a = { backfill: 0, dryRun: false, images: true, fixtures: '', regenerate: false, maxExtractions: 0, maxImages: -1, sources: '' };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--backfill') a.backfill = Math.max(0, Math.min(20, parseInt(argv[++i], 10) || 0));
    else if (k === '--dry-run') a.dryRun = true;
    else if (k === '--no-images') a.images = false;
    else if (k === '--fixtures') a.fixtures = path.resolve(argv[++i]);
    else if (k === '--regenerate') a.regenerate = true;
    else if (k === '--max-extractions') a.maxExtractions = parseInt(argv[++i], 10) || 0;
    else if (k === '--max-images') a.maxImages = parseInt(argv[++i], 10);
    else if (k === '--sources') a.sources = argv[++i];
    else if (k === '--help' || k === '-h') { console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]); process.exit(0); }
    else { console.error('Unknown option ' + k); process.exit(2); }
  }
  return a;
}

export async function main(argv = process.argv.slice(2), env = process.env, deps = {}) {
  const args = parseArgs(argv);
  const paths = { ...PATHS, ...(deps.paths || {}) };
  const now = deps.now || new Date();
  const today = isoDate(now);
  const events = [];
  const log = (kind, detail) => { events.push({ kind, ...detail }); if (!deps.quiet) console.log(`[${kind}]`, Object.values(detail).filter((x) => x != null && x !== '').join(' · ')); };

  const tracker = loadTracker(paths.tracker);
  const overrides = loadOverrides(paths.overrides);

  if (args.regenerate) {
    writeData(tracker, overrides, paths);
    console.log('Rebuilt ' + path.relative(process.cwd(), paths.dataJs));
    return 0;
  }
  if (!args.fixtures && !deps.ask && !env.ANTHROPIC_API_KEY && env.GITHUB_ACTIONS === 'true') {
    console.error('ANTHROPIC_API_KEY is not set. Add it as a repository secret (Settings > Secrets and variables > Actions).');
    return 1;
  }
  const { PoliteClient } = await import('./lib/http.mjs');
  const { readSource, skipReason, loadArticlePage } = await import('./lib/sources.mjs');
  const { makeAsker, extractDeals } = await import('./lib/extract.mjs');

  const client = deps.client || new PoliteClient({
    userAgent: userAgent(env.CRAWLER_CONTACT), botName: BOT_NAME,
    minDelayMs: LIMITS.minDelayMs, timeoutMs: LIMITS.timeoutMs, maxBytes: LIMITS.maxBytes,
    log: (k, d) => log(k, d)
  });
  const ask = deps.ask || makeAsker({ fixturesDir: args.fixtures });
  const summary = {
    date: today, model: args.fixtures ? 'recorded answers' : MODEL, userAgent: client.userAgent,
    sources: [], articles: { read: 0, skipped: 0, extracted: 0, failed: 0, deferred: 0 },
    startups: { new: 0 }, rounds: { new: 0, merged: 0 }, launches: 0, changes: [], dropped: [], images: null, usage: { input: 0, output: 0 }
  };

  tracker.fx = await loadRates(client, tracker.fx, log);

  // 1. Feeds
  const wanted = args.sources ? new Set(args.sources.split(',')) : null;
  const candidates = [];
  for (const source of SOURCES) {
    if (wanted && !wanted.has(source.id)) continue;
    const entry = { id: source.id, name: source.name, url: source.url, ok: false, items: 0, candidates: 0, error: '' };
    summary.sources.push(entry);
    let items;
    try {
      items = await readSource(source, client, { backfillPages: args.backfill });
      entry.ok = true;
      entry.items = items.length;
    } catch (e) {
      entry.error = e.message;
      log('source', { source: source.id, result: 'failed, skipped', detail: e.message });
      continue;
    }
    for (const item of items) {
      const key = item.url;
      if (tracker.seen[key] && !tracker.seen[key].retry) continue;
      const why = skipReason(item, source, { now, maxAgeDays: LIMITS.maxItemAgeDays, backfill: args.backfill > 0 });
      if (why) {
        summary.articles.skipped++;
        // Remember the decision, except for age: a later backfill may still want old items.
        if (!/^older than/.test(why)) tracker.seen[key] = { at: today, result: 'skipped: ' + why };
        continue;
      }
      if (candidates.some((c) => c.item.url === key)) continue;
      candidates.push({ item, source });
      entry.candidates++;
    }
    log('source', { source: source.id, result: `${entry.items} items, ${entry.candidates} to read` });
  }

  // 2. Extraction (newest first; EU-Startups first on equal dates since its feed has the full text)
  const order = SOURCES.map((s) => s.id);
  candidates.sort((a, b) => (a.item.published < b.item.published ? 1 : a.item.published > b.item.published ? -1 : order.indexOf(a.source.id) - order.indexOf(b.source.id)));
  const maxExtractions = args.maxExtractions || (LIMITS.maxExtractions + args.backfill * 10);
  const pagesPerHost = new Map();
  const stopAt = Date.now() + LIMITS.maxMinutes * 60000;
  let calls = 0;
  for (const { item: raw, source } of candidates) {
    const key = raw.url;
    if (calls >= maxExtractions || Date.now() > stopAt) { summary.articles.deferred++; continue; }
    let item = raw;
    if (item.needsPage) {
      const host = new URL(item.url).host;
      const n = pagesPerHost.get(host) || 0;
      if (n >= LIMITS.maxArticlePagesPerHost) { summary.articles.deferred++; continue; }
      pagesPerHost.set(host, n + 1);
      try {
        item = await loadArticlePage(item, client);
      } catch (e) {
        summary.articles.failed++;
        const tries = ((tracker.seen[key] && tracker.seen[key].tries) || 0) + 1;
        const permanent = e.reason === 'robots' || e.reason === 'paywall' || e.status === 403 || e.status === 404 || e.status === 410 || tries >= 3;
        tracker.seen[key] = { at: today, result: 'page not read: ' + e.message, tries, retry: !permanent };
        log('article', { url: key, result: 'page not read', detail: e.message });
        continue;
      }
    }
    summary.articles.read++;
    calls++;
    const res = await extractDeals(item, ask, { now });
    for (const u of res.usage || []) { summary.usage.input += u.input_tokens || 0; summary.usage.output += u.output_tokens || 0; }
    if (!res.ok) {
      summary.articles.failed++;
      const tries = ((tracker.seen[key] && tracker.seen[key].tries) || 0) + 1;
      tracker.seen[key] = { at: today, result: 'not extracted: ' + res.reason, tries, retry: res.retryLater && tries < 3 };
      log('article', { url: key, result: 'not extracted', detail: res.reason });
      continue;
    }
    summary.articles.extracted++;
    const outcomes = [];
    for (const d of res.deals) {
      const what = mergeDeal(tracker, d, item, tracker.fx, today);
      outcomes.push(`${d.company.name}: ${what}`);
      summary.changes.push({ company: d.company.name, what, stage: d.round ? d.round.stage : null, amount: d.round ? d.round.amount : null,
        currency: d.round ? d.round.currency : null, country: d.company.country, source: item.sourceName, url: item.url, descriptionNote: d.company.descriptionNote || null });
      if (what === 'new startup') { summary.startups.new++; if (d.round) summary.rounds.new++; else summary.launches++; }
      else if (what === 'new round') summary.rounds.new++;
      else if (what === 'same round') summary.rounds.merged++;
      else if (what === 'launch') summary.launches++;
    }
    for (const x of res.dropped) summary.dropped.push({ ...x, url: key });
    tracker.seen[key] = { at: today, result: outcomes.length ? outcomes.join('; ') : 'no qualifying deal' + (res.dropped.length ? ' (' + res.dropped.map((x) => `${x.name}: ${x.reason}`).join('; ') + ')' : '') };
    log('article', { source: source.id, title: item.title.slice(0, 90), result: tracker.seen[key].result });
  }

  // 3. Website images
  if (args.images && !args.dryRun) {
    const { captureImages } = await import('./lib/images.mjs');
    const max = args.maxImages >= 0 ? args.maxImages : LIMITS.maxImages + args.backfill * 5;
    try {
      summary.images = await captureImages(tracker, {
        client, userAgent: client.userAgent, max, outDir: paths.images, webDir: PATHS.imagesWeb, today, log, launch: deps.launchBrowser
      });
    } catch (e) {
      summary.images = { error: e.message };
      log('image', { result: 'image step failed, skipped', detail: e.message });
    }
  }

  // 4. Save
  tracker.updated = today;
  pruneSeen(tracker, today);
  summary.requests = client.requests;
  // Rough cost at the default model's list prices ($4 in / $20 out per million tokens); thinking counts as output.
  summary.usage.estimatedUsd = Math.round((summary.usage.input * 4 + summary.usage.output * 20) / 1e4) / 100;
  summary.events = events.filter((e) => e.kind !== 'article');
  const okSources = summary.sources.filter((s) => s.ok).length;
  if (!args.dryRun) {
    saveTracker(paths.tracker, tracker);
    writeData(tracker, overrides, paths);
    fs.writeFileSync(paths.lastRun, JSON.stringify(summary, null, 1) + '\n');
  }
  console.log(`\nSources ok ${okSources}/${summary.sources.length} · articles read ${summary.articles.read}, skipped ${summary.articles.skipped}, failed ${summary.articles.failed}, deferred ${summary.articles.deferred}` +
    ` · new startups ${summary.startups.new}, new rounds ${summary.rounds.new}, merged reports ${summary.rounds.merged}, launches ${summary.launches}` +
    ` · dropped ${summary.dropped.length} · images ${summary.images ? (summary.images.saved ?? 0) + '/' + (summary.images.tried ?? 0) : 'off'}` +
    ` · tokens in ${summary.usage.input}, out ${summary.usage.output}` + (args.dryRun ? ' · dry run, nothing written' : ''));
  return okSources === 0 && summary.sources.length ? 1 : 0;
}

function writeData(tracker, overrides, paths) {
  const data = buildData(tracker, { overrides });
  if (!data.startups.length) {
    console.log('No tracked startups yet, so assets/js/data.js was left as it is.');
    return;
  }
  fs.writeFileSync(paths.dataJs, renderDataJs(data));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then((code) => process.exit(code), (e) => { console.error(e); process.exit(1); });
}
