#!/usr/bin/env node
/*
 * Validates assets/js/data.js and data/eu-startups.txt (the Explore cards the
 * Rust backend writes), and checks that every page's local links point at
 * files that exist. Zero dependencies — run with `npm run check` or
 * `node scripts/check.js`. Exits with code 1 if anything is wrong.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const errors = [];
const warn = [];

// ---- load the data file the same way a browser would --------------------
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/data.js'), 'utf8'), sandbox, { filename: 'data.js' });
const D = sandbox.window.UPTODATE_DATA;
if (!D) {
  console.error('data.js did not define window.UPTODATE_DATA');
  process.exit(1);
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z'));
const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s);
const dupes = (arr) => arr.filter((v, i) => arr.indexOf(v) !== i);

const industrySlugs = D.industries.map((i) => i.slug);
const investorSlugs = D.investors.map((i) => i.slug);
const startupSlugs = D.startups.map((s) => s.slug);
const cityNames = Object.keys(D.cities);
const WORKPLACES = ['Remote', 'Hybrid', 'On-site'];

dupes(industrySlugs).forEach((s) => errors.push(`duplicate industry slug "${s}"`));
dupes(investorSlugs).forEach((s) => errors.push(`duplicate investor slug "${s}"`));
dupes(startupSlugs).forEach((s) => errors.push(`duplicate startup slug "${s}"`));
if (!isDate(D.updated)) errors.push('`updated` must be a YYYY-MM-DD date');

D.investors.forEach((inv) => {
  const where = `investor "${inv.slug}"`;
  ['slug', 'name', 'type', 'city', 'blurb'].forEach((k) => { if (!inv[k]) errors.push(`${where}: missing ${k}`); });
  if (!isHex(inv.color || '')) errors.push(`${where}: color must be #rrggbb`);
  (inv.focus || []).forEach((f) => { if (!industrySlugs.includes(f)) errors.push(`${where}: unknown focus industry "${f}"`); });
  if (!cityNames.includes(inv.city)) warn.push(`${where}: city "${inv.city}" is not in the cities map`);
});

let latest = '';
D.startups.forEach((s) => {
  const where = `startup "${s.slug}"`;
  ['slug', 'name', 'tagline', 'about', 'industry', 'city', 'domain'].forEach((k) => { if (!s[k]) errors.push(`${where}: missing ${k}`); });
  if (!/^[a-z0-9-]+$/.test(s.slug)) errors.push(`${where}: slug must be lowercase letters, digits and dashes`);
  if (!industrySlugs.includes(s.industry)) errors.push(`${where}: unknown industry "${s.industry}"`);
  if (!cityNames.includes(s.city)) errors.push(`${where}: city "${s.city}" missing from the cities map`);
  if (!isHex(s.color || '')) errors.push(`${where}: color must be #rrggbb`);
  if (!Number.isInteger(s.founded) || s.founded < 1990) errors.push(`${where}: founded must be a year`);
  if (!Number.isInteger(s.team) || s.team < 1) errors.push(`${where}: team must be a positive integer`);
  if ('featured' in s && typeof s.featured !== 'boolean') errors.push(`${where}: featured must be true or false`);
  if ('image' in s) {
    if (typeof s.image !== 'string' || !s.image.trim()) errors.push(`${where}: image must be a path or URL`);
    else if (!/^(https?:|data:)/i.test(s.image) && !fs.existsSync(path.join(root, s.image.split(/[?#]/)[0]))) errors.push(`${where}: image "${s.image}" not found`);
  }
  if (s.tagline && s.tagline.length > 70) warn.push(`${where}: tagline is ${s.tagline.length} chars (aim for 70 or fewer)`);
  if (!Array.isArray(s.rounds) || !s.rounds.length) errors.push(`${where}: needs at least one funding round`);
  (s.rounds || []).forEach((r, i) => {
    const [stage, amount, date, invs] = r;
    if (!D.stages.includes(stage)) errors.push(`${where} round ${i + 1}: unknown stage "${stage}"`);
    if (typeof amount !== 'number' || amount <= 0) errors.push(`${where} round ${i + 1}: amount must be a positive number (millions)`);
    if (!isDate(date)) errors.push(`${where} round ${i + 1}: bad date "${date}"`);
    else {
      if (date > latest) latest = date;
      if (Number(date.slice(0, 4)) < s.founded) errors.push(`${where} round ${i + 1}: dated before the company was founded`);
    }
    if (!Array.isArray(invs) || !invs.length) errors.push(`${where} round ${i + 1}: needs at least one investor`);
    (invs || []).forEach((v) => { if (!investorSlugs.includes(v)) errors.push(`${where} round ${i + 1}: unknown investor "${v}"`); });
  });
  (s.founders || []).forEach((f, i) => { if (!Array.isArray(f) || f.length !== 2) errors.push(`${where} founder ${i + 1}: use [name, role]`); });
  (s.jobs || []).forEach((j, i) => {
    if (!Array.isArray(j) || j.length !== 4) errors.push(`${where} job ${i + 1}: use [title, department, location, workplace]`);
    else if (!WORKPLACES.includes(j[3])) errors.push(`${where} job ${i + 1}: workplace must be one of ${WORKPLACES.join(', ')}`);
  });
});
if (latest && latest !== D.updated) warn.push(`\`updated\` is ${D.updated} but the newest round is dated ${latest}`);

// ---- data/eu-startups.txt: the Explore cards written by backend/ ---------------
const CARD_FIELDS = ['name', 'description', 'industry', 'stage', 'amount', 'currency', 'city', 'country', 'date', 'image', 'image_source', 'image_bg', 'website', 'link', 'source'];
const cardsFile = path.join(root, 'data/eu-startups.txt');
let cardCount = null;
if (fs.existsSync(cardsFile)) {
  const blocks = fs.readFileSync(cardsFile, 'utf8').split(/\r?\n\s*\r?\n/);
  const cards = [];
  blocks.forEach((block, b) => {
    const fields = {};
    block.split(/\r?\n/).filter((l) => l.trim() && !/^\s*#/.test(l)).forEach((line) => {
      const i = line.indexOf(':');
      const k = i > 0 ? line.slice(0, i).trim().toLowerCase() : '';
      if (k && (CARD_FIELDS.includes(k) || k === 'updated')) fields[k] = line.slice(i + 1).trim();
      else errors.push(`eu-startups.txt, block ${b + 1}: can't read the line "${line.trim().slice(0, 60)}" (expected "field: value")`);
    });
    if (fields.name !== undefined || fields.link !== undefined) cards.push(fields);
  });
  const links = cards.map((c) => c.link);
  dupes(links).forEach((l) => errors.push(`eu-startups.txt: the article ${l} appears twice`));
  cards.forEach((c, i) => {
    const where = `eu-startups.txt card ${i + 1} (${c.name || 'no name'})`;
    if (!c.name) errors.push(`${where}: needs a name`);
    if (!/^https:\/\/(www\.)?eu-startups\.com\//.test(c.link || '')) errors.push(`${where}: link must be an EU-Startups article`);
    if (c.date && !isDate(c.date)) errors.push(`${where}: date must be YYYY-MM-DD`);
    if (c.amount && !(Number(c.amount.replace(',', '.')) > 0)) errors.push(`${where}: amount must be a number of millions, or empty`);
    if (c.amount && !/^[A-Z]{3}$/.test(c.currency || '')) errors.push(`${where}: an amount needs a currency (EUR, GBP, USD…)`);
    if (c.industry && !industrySlugs.includes(c.industry)) errors.push(`${where}: unknown industry "${c.industry}" (use ${industrySlugs.join(', ')} or leave it empty)`);
    if (c.website && !/^https?:\/\//.test(c.website)) errors.push(`${where}: website must be a full http(s) address`);
    if (c.image && /^assets\/img\/logos\//.test(c.image)) {
      if (!fs.existsSync(path.join(root, c.image))) errors.push(`${where}: logo file "${c.image}" not found`);
    } else if (c.image && !/^https?:\/\//.test(c.image)) errors.push(`${where}: image must be a full http(s) address or a file in assets/img/logos/`);
    if (c.image_bg && !['dark', 'light'].includes(c.image_bg)) errors.push(`${where}: image_bg must be dark or light`);
  });
  cardCount = cards.length;
}

// ---- check local href/src references in every HTML page -------------------
const pages = fs.readdirSync(root).filter((f) => f.endsWith('.html'));
pages.forEach((page) => {
  const html = fs.readFileSync(path.join(root, page), 'utf8');
  const refs = [...html.matchAll(/\b(?:href|src)="([^"#?]+)[^"]*"/g)].map((m) => m[1]);
  refs.filter((r) => !/^(https?:|mailto:|data:)/.test(r)).forEach((r) => {
    if (!fs.existsSync(path.join(root, r))) errors.push(`${page}: broken local reference "${r}"`);
  });
});

// ---- report ----------------------------------------------------------------
const jobs = D.startups.reduce((n, s) => n + (s.jobs || []).length, 0);
const rounds = D.startups.reduce((n, s) => n + (s.rounds || []).length, 0);
console.log(`Checked ${D.startups.length} startups, ${D.investors.length} investors, ${rounds} rounds, ${jobs} jobs, ${pages.length} pages` +
  (cardCount == null ? '.' : `, and ${cardCount} EU-Startups cards.`));
warn.forEach((w) => console.warn('  warning: ' + w));
if (errors.length) {
  errors.forEach((e) => console.error('  error:   ' + e));
  console.error(`\n${errors.length} problem(s) found.`);
  process.exit(1);
}
console.log('All good.');
