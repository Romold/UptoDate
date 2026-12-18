/*
 * Writes assets/js/data.js from data/tracker.json, in the same shape the site
 * already reads (see the comment at the top of the generated file). Optional
 * hand corrections come from data/overrides.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { STAGES, INDUSTRIES, EUROPE, ROOT } from './config.mjs';
import { colorFor } from './store.mjs';

const COUNTRY_NAMES = { ...EUROPE, US: 'United States', CA: 'Canada', IL: 'Israel', TR: 'Turkey', IN: 'India', SG: 'Singapore', AE: 'United Arab Emirates', JP: 'Japan', CN: 'China', AU: 'Australia', BR: 'Brazil' };
export const countryName = (cc) => COUNTRY_NAMES[cc] || cc || '';

export function loadOverrides(file) {
  if (!fs.existsSync(file)) return { hide: [], startups: {}, investors: {}, add: { startups: [], investors: [] } };
  const o = JSON.parse(fs.readFileSync(file, 'utf8'));
  const add = o.add || {};
  return { hide: o.hide || [], startups: o.startups || {}, investors: o.investors || {}, add: { startups: add.startups || [], investors: add.investors || [] } };
}

/** Apply hand corrections: each field replaces the generated one; null removes it. */
function applyOverride(e, o) {
  for (const [k, v] of Object.entries(o || {})) {
    if (v === null) delete e[k];
    else e[k] = v;
  }
  return e;
}

/** Build the plain object that becomes window.UPTODATE_DATA. */
export function buildData(t, { overrides = { hide: [], startups: {}, investors: {}, add: { startups: [], investors: [] } }, root = ROOT } = {}) {
  const hidden = new Set(overrides.hide);
  const startups = t.startups.filter((s) => !hidden.has(s.slug) && (s.rounds.length || s.launched));
  const cities = {};
  const usedInvestors = new Map();
  const currencies = new Set(['EUR']);
  const lastDate = (s) => (s.rounds.length ? s.rounds[s.rounds.length - 1].date : s.launched || s.added);

  const outStartups = startups.slice().sort((a, b) => (lastDate(a) < lastDate(b) ? 1 : lastDate(a) > lastDate(b) ? -1 : a.name.localeCompare(b.name)))
    .map((s) => {
      const city = s.city || countryName(s.country);
      cities[city] = countryName(s.country);
      const e = {
        slug: s.slug, name: s.name, tagline: s.tagline, about: s.about || '', industry: s.industry, tags: s.tags || [],
        city
      };
      if (s.founded) e.founded = s.founded;
      if (s.team) e.team = s.team;
      e.color = s.color || colorFor(s.slug);
      if (s.domain) e.domain = s.domain;
      if (s.website) e.website = s.website;
      if (s.image && fs.existsSync(path.join(root, s.image))) e.image = s.image;
      e.added = s.added;
      if (s.launched) e.launched = s.launched;
      e.founders = s.founders || [];
      e.rounds = s.rounds.map((r) => {
        const lead = r.investors.filter((v) => v.lead).map((v) => v.slug);
        const rest = r.investors.filter((v) => !v.lead).map((v) => v.slug);
        [...lead, ...rest].forEach((v) => usedInvestors.set(v, (usedInvestors.get(v) || 0) + 1));
        if (r.currency) currencies.add(r.currency);
        const meta = { currency: r.currency || null, sources: r.sources.map((x) => [x.name, x.url]) };
        if (!lead.length) meta.lead = false;
        if (lead.length > 1) meta.leads = lead.length;
        return [r.stage, r.amount, r.date, [...lead, ...rest], meta];
      });
      if (!e.rounds.length && s.launched) e.sources = s.sources.map((x) => [x.name, x.url]);
      e.jobs = [];
      return applyOverride(e, overrides.startups[s.slug]);
    });

  // Investor focus: the industries of the companies they backed, most frequent first.
  const focus = new Map();
  for (const s of outStartups) for (const r of s.rounds) for (const v of r[3]) {
    const m = focus.get(v) || new Map();
    m.set(s.industry, (m.get(s.industry) || 0) + 1);
    focus.set(v, m);
  }
  const outInvestors = t.investors.filter((v) => usedInvestors.has(v.slug)).map((v) => {
    const e = { slug: v.slug, name: v.name, type: v.type || 'Other' };
    if (v.city) e.city = v.city;
    if (v.country) e.country = countryName(v.country);
    e.focus = [...(focus.get(v.slug) || new Map()).entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]).slice(0, 4);
    e.color = colorFor('inv-' + v.slug);
    return applyOverride(e, overrides.investors[v.slug]);
  }).sort((a, b) => (usedInvestors.get(b.slug) - usedInvestors.get(a.slug)) || a.name.localeCompare(b.name));

  // Entries added by hand in data/overrides.json ("add"), already in data.js shape.
  const add = overrides.add || { startups: [], investors: [] };
  for (const v of add.investors) if (!outInvestors.some((x) => x.slug === v.slug)) outInvestors.push(v);
  for (const s of add.startups) {
    if (outStartups.some((x) => x.slug === s.slug)) continue;
    outStartups.push(s);
    if (s.city && !(s.city in cities)) cities[s.city] = s.country || '';
    for (const r of s.rounds || []) if (r[4] && r[4].currency) currencies.add(r[4].currency);
  }

  const fx = { EUR: 1 };
  for (const c of currencies) if (t.fx && t.fx.eurPer && t.fx.eurPer[c]) fx[c] = Number(t.fx.eurPer[c].toPrecision(5));

  return {
    live: true,
    updated: t.updated,
    currency: 'EUR',
    fx,
    fxDate: (t.fx && t.fx.date) || '',
    stages: STAGES,
    industries: INDUSTRIES,
    cities: Object.fromEntries(Object.entries(cities).sort((a, b) => a[0].localeCompare(b[0]))),
    investors: outInvestors,
    startups: outStartups
  };
}

const HEADER = `/*
 * UptoDate data: European startups and their funding rounds
 * ------------------------------------------------------------------
 * GENERATED FILE. Do not edit by hand: it is rewritten every day by the
 * tracker in pipeline/ (see README, "Daily data updates"). Corrections and
 * removals go in data/overrides.json; the full record with every source
 * link is data/tracker.json.
 *
 * Facts come from European startup news (EU-Startups, Tech.eu, Trending
 * Topics, Silicon Canals); every round links to the articles that reported it.
 * Taglines and "about" texts were written by an AI model (Claude) from those
 * articles, in its own words, and checked for copied phrases.
 *
 * Shapes (same as before, plus a few optional fields)
 *   live:       true for tracked data (the demo set has no such key)
 *   currency:   currency used for totals; fx: euros per unit of each currency
 *   industries: { slug, short, name, blurb }
 *   cities:     { "City name": "Country" }
 *   investors:  { slug, name, type, city?, country?, focus:[industry slugs], color, blurb? }
 *   startups:   {
 *     slug, name, tagline, about, industry, tags:[], city, color,
 *     founded?, team?, domain?, website?, image?, added, launched?,
 *     founders: [[name, role]],
 *     rounds:   [[stage, amountInMillions or null, "YYYY-MM-DD", [investorSlugs, leads first],
 *                { currency, sources: [[outlet, url]], lead: false when no lead was named,
 *                  leads: how many of the first investors co-led, when more than one }]],
 *     jobs:     [] (not tracked yet)
 *   }
 */
`;

export function renderDataJs(data) {
  const j = (x) => JSON.stringify(x);
  const lines = [];
  lines.push(HEADER + 'window.UPTODATE_DATA = {');
  lines.push(`  live: true,`);
  lines.push(`  updated: ${j(data.updated)},`);
  lines.push(`  currency: ${j(data.currency)},`);
  lines.push(`  fx: ${j(data.fx)},`);
  lines.push(`  fxDate: ${j(data.fxDate)},`);
  lines.push('');
  lines.push(`  stages: ${j(data.stages)},`);
  lines.push('');
  lines.push('  industries: [');
  lines.push(data.industries.map((i) => '    ' + j(i)).join(',\n'));
  lines.push('  ],');
  lines.push('');
  lines.push('  cities: {');
  lines.push(Object.entries(data.cities).map(([k, v]) => `    ${j(k)}: ${j(v)}`).join(',\n'));
  lines.push('  },');
  lines.push('');
  lines.push('  investors: [');
  lines.push(data.investors.map((v) => '    ' + j(v)).join(',\n'));
  lines.push('  ],');
  lines.push('');
  lines.push('  startups: [');
  lines.push(data.startups.map((s) => {
    const { rounds, founders, ...rest } = s;
    return '    {\n      ' + j(rest).slice(1, -1).replace(/,"(?=[a-z]+":)/g, ',\n      "') +
      ',\n      "founders": ' + j(founders) +
      ',\n      "rounds": [\n' + rounds.map((r) => '        ' + j(r)).join(',\n') + '\n      ]\n    }';
  }).join(',\n'));
  lines.push('  ]');
  lines.push('};');
  return lines.join('\n') + '\n';
}
