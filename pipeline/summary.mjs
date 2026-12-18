#!/usr/bin/env node
/* Prints a Markdown summary of data/last-run.json, used for the daily pull request comment. */
import fs from 'node:fs';
import { PATHS } from './lib/config.mjs';

const file = process.argv.slice(2).find((a) => !a.startsWith('--')) || PATHS.lastRun;
if (!fs.existsSync(file)) { console.log('No run summary found.'); process.exit(0); }
const r = JSON.parse(fs.readFileSync(file, 'utf8'));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// --line: one line for the commit message. --notable: exit 0 only if the run found or left out something, or a source failed.
if (process.argv.includes('--line') || process.argv.includes('--notable')) {
  const parts = [];
  if (r.startups.new) parts.push(plural(r.startups.new, 'new startup', 'new startups'));
  if (r.rounds.new) parts.push(plural(r.rounds.new, 'new round', 'new rounds'));
  if (r.launches) parts.push(plural(r.launches, 'launch', 'launches'));
  if (r.rounds.merged) parts.push(plural(r.rounds.merged, 'extra report', 'extra reports'));
  const failed = r.sources.filter((s) => !s.ok).length;
  if (process.argv.includes('--notable')) process.exit(parts.length || failed || r.dropped.length ? 0 : 1);
  console.log(`Startup data ${r.date}: ${parts.length ? parts.join(', ') : 'no new rounds'}` + (failed ? ` (${plural(failed, 'source', 'sources')} failed)` : ''));
  process.exit(0);
}
const money = (a, c) => (a == null ? 'undisclosed' : `${c || ''} ${a}M`.trim());
const out = [];
out.push(`### Tracker run, ${r.date}`);
out.push('');
const label = (s) => (r.sources.filter((x) => x.name === s.name).length > 1 ? s.id : s.name);
out.push('**Sources:** ' + r.sources.map((s) => (s.ok ? `${label(s)} ✓ (${s.items} items, ${s.candidates} read)` : `${label(s)} ✗ ${s.error}`)).join(' · '));
out.push('');
out.push(`**Articles:** ${r.articles.read} read, ${r.articles.skipped} skipped by the pre-filter, ${r.articles.failed} failed, ${r.articles.deferred} left for the next run.`);
const groups = { 'new startup': 'New startups', 'new round': 'New rounds for known startups', 'same round': 'Extra reports merged into known rounds', launch: 'Launches' };
for (const [what, title] of Object.entries(groups)) {
  const list = (r.changes || []).filter((c) => c.what === what);
  if (!list.length) continue;
  out.push('');
  out.push(`**${title} (${list.length})**`);
  for (const c of list) {
    out.push(`- ${c.company} (${c.country})${c.stage ? `: ${c.stage}, ${money(c.amount, c.currency)}` : ''} · [${c.source}](${c.url})${c.descriptionNote ? ' · ⚠️ description ' + c.descriptionNote : ''}`);
  }
}
if (r.dropped.length) {
  out.push('');
  out.push(`<details><summary>Left out (${r.dropped.length})</summary>\n`);
  for (const d of r.dropped) out.push(`- ${d.name}: ${d.reason} · [article](${d.url})`);
  out.push('\n</details>');
}
out.push('');
out.push(`**Images:** ${r.images ? (r.images.error ? 'step failed: ' + r.images.error : `${r.images.saved} saved of ${r.images.tried} tried`) : 'off'}`);
out.push(`**Claude usage:** ${r.usage.input.toLocaleString('en')} input and ${r.usage.output.toLocaleString('en')} output tokens (about $${r.usage.estimatedUsd ?? '?'}) with ${r.model}.`);
out.push(`**Requests to news and company sites:** ${r.requests}, as \`${r.userAgent}\`.`);
console.log(out.join('\n'));
