/*
 * The tracker's own record (data/tracker.json): every startup and round with
 * all the articles that reported it, plus which feed items were already read.
 * The site's data.js is generated from this file.
 *
 * Deduplication: a startup is the same if its website domain matches, or its
 * name matches (legal suffixes ignored) in the same country. A round is the
 * same if the stage is compatible, the dates are close and the amounts agree
 * once converted to euros. Every source link is kept on the merged round.
 */
import fs from 'node:fs';
import path from 'node:path';
import { STAGES, VAGUE_STAGES, LIMITS } from './config.mjs';
import { slugify, coreCompanyKey, investorKey, daysBetween } from './text.mjs';
import { toEur } from './fx.mjs';

export function emptyTracker() {
  return { version: 1, updated: '', fx: null, seen: {}, startups: [], investors: [] };
}

export function loadTracker(file) {
  if (!fs.existsSync(file)) return emptyTracker();
  const t = JSON.parse(fs.readFileSync(file, 'utf8'));
  return { ...emptyTracker(), ...t };
}

export function saveTracker(file, t) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(t, null, 1) + '\n');
}

/* ---------------------------------------------------------------- colours */
const COLORS = ['#3b6fd8', '#2f9e8f', '#d0643b', '#7a57c9', '#c9478a', '#3d8f4f', '#b8862b', '#4a7fa8', '#9c4f3d', '#5c6bc0',
  '#2b8a9e', '#a65fb4', '#c0563f', '#4f8a3a', '#7d6a2e', '#3f5f9e'];
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; // mix so the low bits vary too
  return h >>> 0;
}
export const colorFor = (slug) => COLORS[hash(slug) % COLORS.length];

/* --------------------------------------------------------------- matching */
export function findStartup(t, company) {
  const key = coreCompanyKey(company.name);
  if (company.domain) {
    const byDomain = t.startups.find((s) => s.domain && s.domain === company.domain);
    if (byDomain) return byDomain;
  }
  return t.startups.find((s) => {
    if (!(s.keys || [coreCompanyKey(s.name)]).includes(key)) return false;
    if (s.country && company.country && s.country !== company.country) return false;
    if (s.domain && company.domain && s.domain !== company.domain) return false;
    return true;
  }) || null;
}

const SPECIFIC = (stage) => !VAGUE_STAGES.includes(stage) && !['Debt', 'Grant'].includes(stage);

/** The existing round that `n` reports again, or null. */
export function findRound(startup, n, fx) {
  for (const r of startup.rounds) {
    const compatible = r.stage === n.stage || VAGUE_STAGES.includes(r.stage) || VAGUE_STAGES.includes(n.stage);
    if (!compatible) continue;
    const days = Math.abs(daysBetween(r.date, n.date));
    const a = toEur(r.amount, r.currency, fx);
    const b = toEur(n.amount, n.currency, fx);
    const amountsAgree = a == null || b == null || (Math.max(a, b) / Math.min(a, b) <= 1.25);
    if (days <= 45 && amountsAgree) return r;
    // A later close or extension of the same lettered round.
    if (r.stage === n.stage && SPECIFIC(n.stage) && days <= 270) return r;
  }
  return null;
}

/* ---------------------------------------------------------------- merging */
function uniqueSlug(list, base) {
  let slug = base || 'startup';
  for (let i = 2; list.some((x) => x.slug === slug); i++) slug = `${base}-${i}`;
  return slug;
}

export function upsertInvestor(t, v) {
  const key = investorKey(v.name);
  let inv = t.investors.find((x) => x.key === key);
  if (!inv) {
    inv = { slug: uniqueSlug(t.investors, slugify(v.name)), name: v.name, key, type: v.type, city: v.city || null, country: v.country || null };
    t.investors.push(inv);
  } else {
    if ((!inv.type || inv.type === 'Other') && v.type && v.type !== 'Other') inv.type = v.type;
    if (!inv.city && v.city) inv.city = v.city;
    if (!inv.country && v.country) inv.country = v.country;
  }
  return inv;
}

function addSource(list, src) {
  if (!list.some((x) => x.url === src.url)) list.push(src);
  list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/**
 * Add one checked deal from one article. Returns what happened:
 * 'new startup', 'new round', 'same round' (another source for a known round) or 'launch'.
 */
export function mergeDeal(t, deal, item, fx, today) {
  const c = deal.company;
  const src = { name: item.sourceName, url: item.url, title: item.title, date: item.published || today };
  let s = findStartup(t, c);
  let outcome;
  if (!s) {
    const slug = uniqueSlug(t.startups, slugify(c.name));
    s = {
      slug, name: c.name, keys: [coreCompanyKey(c.name)], domain: c.domain, website: c.website,
      tagline: c.tagline, about: c.about, descriptionNote: c.descriptionNote || null,
      industry: c.industry, tags: c.tags, city: c.city, country: c.country,
      founded: c.founded, team: c.team, founders: c.founders,
      color: colorFor(slug), image: null, imageTried: null, imageNote: null,
      added: today, launched: null, sources: [], rounds: []
    };
    t.startups.push(s);
    outcome = 'new startup';
  } else {
    const k = coreCompanyKey(c.name);
    if (!s.keys.includes(k)) s.keys.push(k);
    for (const f of ['domain', 'website', 'city', 'founded', 'team']) if (s[f] == null && c[f] != null) s[f] = c[f];
    if (!s.about && c.about && !c.descriptionNote) { s.about = c.about; s.tagline = c.tagline; s.descriptionNote = null; }
    if (!s.tags || !s.tags.length) s.tags = c.tags;
    for (const f of c.founders) if (!s.founders.some((x) => x[0].toLowerCase() === f[0].toLowerCase())) s.founders.push(f);
  }
  addSource(s.sources, src);

  if (deal.kind === 'launch' && !deal.round) {
    if (!s.launched) s.launched = src.date;
    return outcome || 'launch';
  }
  const r0 = deal.round;
  const n = {
    stage: r0.stage, amount: r0.amount, currency: r0.currency, date: src.date,
    investors: r0.investors.map((v) => ({ slug: upsertInvestor(t, v).slug, lead: v.lead })),
    sources: [src]
  };
  const r = findRound(s, n, fx);
  if (!r) {
    s.rounds.push(n);
    s.rounds.sort((a, b) => (a.date < b.date ? -1 : 1));
    return outcome || 'new round';
  }
  // Same round from another article: combine what each report adds.
  if (VAGUE_STAGES.includes(r.stage) && !VAGUE_STAGES.includes(n.stage)) r.stage = n.stage;
  if (r.amount == null && n.amount != null) { r.amount = n.amount; r.currency = n.currency; }
  else if (r.amount != null && n.amount != null && n.date > r.date) {
    const a = toEur(r.amount, r.currency, fx), b = toEur(n.amount, n.currency, fx);
    if (a != null && b != null && b > a * 1.25) { r.amount = n.amount; r.currency = n.currency; } // a later, bigger close
  }
  for (const v of n.investors) {
    const have = r.investors.find((x) => x.slug === v.slug);
    if (have) have.lead = have.lead || v.lead;
    else r.investors.push(v);
  }
  addSource(r.sources, src);
  if (src.date < r.date) r.date = src.date; // the first report dates the round
  return outcome || 'same round';
}

/** Forget processed feed items after a while so the file stays small. */
export function pruneSeen(t, today) {
  for (const [k, v] of Object.entries(t.seen)) {
    if (v && v.at && daysBetween(v.at, today) > LIMITS.forgetSeenAfterDays) delete t.seen[k];
  }
}

export { STAGES };
