#!/usr/bin/env node
/*
 * One-time script: replace each Explore card's picture with the startup's own logo.
 *
 * For every card in data/eu-startups.txt it:
 *   1. opens the card's EU-Startups article and takes the startup's website from
 *      it (the link on the company's name; never guessed);
 *   2. opens that website in a headless browser and finds the logo, in this order:
 *        a. an img or inline svg in the header or nav that says "logo" (class, id,
 *           alt, src, or a parent element)
 *        b. an img or svg inside the header link to the homepage
 *        c. a CSS background image on a header element with "logo" in its class or id
 *        d. the logo in the site's JSON-LD structured data
 *        e. the apple-touch-icon or the largest favicon (reported as "fallback icon")
 *   3. downloads it to assets/img/logos/<startup>.<svg|png|webp|…> (SVG preferred),
 *      works out whether it needs a dark or a light background, and points the
 *      card's image at it (fields image, image_source and image_bg).
 *
 * Cards it can't do keep their current picture and go on the "needs manual
 * check" list in data/logos-report.md, with the reason.
 *
 * Polite: it follows robots.txt, waits between requests to the same site,
 * retries a failed request once, and never gets around logins, CAPTCHAs or
 * bot checks (those sites go on the manual check list).
 *
 * Needs Node 18+ and Playwright with Chromium:
 *   npm install --no-save playwright && npx playwright install chromium
 * Run from the project folder:
 *   node scripts/fetch-logos.mjs                  every card that has no logo yet
 *   node scripts/fetch-logos.mjs --only "Earendil,Einride"
 *   node scripts/fetch-logos.mjs --limit 5        the first 5 cards
 *   node scripts/fetch-logos.mjs --websites-only  only step 1, writes nothing
 *   node scripts/fetch-logos.mjs --force          redo cards that already have a logo
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CARDS = path.join(ROOT, 'data/eu-startups.txt');
const LOGO_DIR = path.join(ROOT, 'assets/img/logos');
const LOGO_WEB = 'assets/img/logos';
const REPORT = path.join(ROOT, 'data/logos-report.md');
const UA = 'Mozilla/5.0 (compatible; UptoDateBot/1.0' + (process.env.CRAWLER_CONTACT ? '; +' + process.env.CRAWLER_CONTACT : '') + ')';
const BOT = 'uptodatebot';
const WAIT_EU_STARTUPS = 5000; // ms between requests to eu-startups.com
const WAIT_SITE = 2000;        // ms between requests to the same company site

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : null; };
const ONLY = (opt('--only') || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
const LIMIT = Number(opt('--limit')) || 0;
const FORCE = args.includes('--force');
const WEBSITES_ONLY = args.includes('--websites-only');
const DEBUG = args.includes('--debug');

let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)('playwright'));
} catch {
  console.error('Playwright is needed: npm install --no-save playwright && npx playwright install chromium');
  process.exit(1);
}

/* ------------------------------------------------------------ the cards file */
function readCards() {
  const text = fs.readFileSync(CARDS, 'utf8');
  const blocks = text.split(/\n\s*\n/);
  const cards = [];
  blocks.forEach((block, i) => {
    const f = {};
    for (const line of block.split('\n')) {
      if (/^\s*#/.test(line)) continue;
      const k = line.indexOf(':');
      if (k > 0) f[line.slice(0, k).trim()] = line.slice(k + 1).trim();
    }
    if (f.name && f.link) cards.push({ block: i, ...f });
  });
  return { blocks, cards };
}

/** Set fields of one card's block, keeping every other line exactly as it is. */
function setFields(blocks, card, values) {
  const lines = blocks[card.block].split('\n');
  for (const [k, v] of Object.entries(values)) {
    const i = lines.findIndex((l) => l.startsWith(k + ':'));
    if (i > -1) lines[i] = `${k}: ${v}`;
    else {
      const after = lines.findIndex((l) => l.startsWith('image_source:'));
      lines.splice(after > -1 ? after + 1 : lines.length, 0, `${k}: ${v}`);
    }
  }
  blocks[card.block] = lines.join('\n');
}

const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

/* ------------------------------------------------------------ politeness */
const lastHit = new Map();
async function pace(url) {
  const host = hostOf(url);
  const wait = (lastHit.get(host) || 0) + (/eu-startups\.com$/.test(host) ? WAIT_EU_STARTUPS : WAIT_SITE) - Date.now();
  if (wait > 0) await sleep(wait);
  lastHit.set(host, Date.now());
}

const robotsCache = new Map();
/** robots.txt (RFC 9309): the group naming our bot, else "*"; longest match wins, Allow on a tie. */
function robotsAllows(text, pathAndQuery) {
  const groups = [];
  let cur = null, lastAgent = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    const k = line.indexOf(':');
    if (k < 0) continue;
    const key = line.slice(0, k).trim().toLowerCase(), val = line.slice(k + 1).trim();
    if (key === 'user-agent') {
      if (!lastAgent) groups.push(cur = { agents: [], rules: [] });
      cur.agents.push(val.toLowerCase());
      lastAgent = true;
    } else {
      lastAgent = false;
      if (cur && (key === 'allow' || key === 'disallow') && val) cur.rules.push([key === 'allow', val]);
    }
  }
  const named = groups.filter((g) => g.agents.some((a) => a !== '*' && BOT.startsWith(a)));
  const use = named.length ? named : groups.filter((g) => g.agents.includes('*'));
  const match = (pat, p) => {
    const anchored = pat.endsWith('$');
    const re = new RegExp('^' + pat.replace(/\$$/, '').split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (anchored ? '$' : ''));
    return re.test(p);
  };
  let best = null;
  for (const g of use) for (const [allow, pat] of g.rules) {
    if (match(pat, pathAndQuery) && (!best || pat.length > best[0] || (pat.length === best[0] && allow))) best = [pat.length, allow];
  }
  return best ? best[1] : true;
}

/* ------------------------------------------------------------ the browser */
const CHALLENGE_TITLE = /<title>\s*(just a moment|attention required|access denied|verify you are human|security check|are you a robot)/i;
const CHALLENGE_MARK = /cf-chl|challenge-platform|captcha-delivery|px-captcha|g-recaptcha|h-captcha|turnstile/i;
/** A bot check or CAPTCHA instead of the page (an ordinary page may still carry a reCAPTCHA form, so markers count only on an error or a near-empty page). */
const isBotCheck = (html, status, textLength) => CHALLENGE_TITLE.test(html) || (CHALLENGE_MARK.test(html) && (status >= 400 || textLength < 400));
const TRACKERS = /(googletagmanager|google-analytics|doubleclick|googlesyndication|facebook\.(com|net)|connect\.facebook|hotjar|licdn|linkedin\.com\/(px|li)|clarity\.ms|hubspot|hs-analytics|hs-scripts|segment\.(io|com)|mixpanel|intercom|crisp\.chat|tiktok|twitter\.com\/i|ads\.|adservice|hellobar|cookiebot|onetrust|usercentrics|didomi|consentmanager)/i;

let browser, context;
async function open() {
  browser = await chromium.launch();
  context = await browser.newContext({ userAgent: UA, viewport: { width: 1366, height: 900 }, locale: 'en-GB' });
  await context.route('**/*', (route) => (TRACKERS.test(route.request().url()) ? route.abort() : route.continue()));
}

class Blocked extends Error {}

/** Load a URL in a fresh page (retried once). `full` lets the page run its scripts and load everything. */
async function visit(url, { full = false, settle = 0 } = {}) {
  const u = new URL(url);
  if (!robotsCache.has(u.origin)) {
    let rules = null;
    let problem = '';
    for (let attempt = 1; attempt <= 2 && rules == null; attempt++) {
      await pace(url);
      const p = await context.newPage();
      const r = await p.goto(u.origin + '/robots.txt', { timeout: 20000 }).catch((e) => { problem = e.message.split('\n')[0]; return null; });
      const text = r ? await r.text().catch(() => '') : '';
      await p.close();
      if (!r) continue;
      // A 502 "upstream request failed" comes from the network in between, not from the site: retry, then give up on the site.
      if (r.status() === 502 && /upstream request failed/i.test(text)) { problem = 'the site could not be reached from this network (HTTP 502 from the proxy)'; continue; }
      // RFC 9309: a missing robots.txt (4xx) allows everything; a server error means stay away.
      if (r.ok()) rules = isBotCheck(text, r.status(), text.length) ? 'User-agent: *\nDisallow: /' : text;
      else rules = r.status() >= 500 ? 'User-agent: *\nDisallow: /' : '';
    }
    if (rules == null) throw new Error(problem || 'robots.txt could not be read');
    robotsCache.set(u.origin, rules);
  }
  if (!robotsAllows(robotsCache.get(u.origin), u.pathname + u.search)) throw new Blocked('robots.txt does not allow it');
  for (let attempt = 1; attempt <= 2; attempt++) {
    await pace(url);
    const page = await context.newPage();
    if (!full) await page.route('**/*', (route) => (route.request().resourceType() === 'document' ? route.continue() : route.abort()));
    try {
      const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      const status = resp ? resp.status() : 0;
      const head = (await page.content()).slice(0, 30000);
      const textLength = await page.evaluate(() => (document.body ? document.body.innerText.length : 0)).catch(() => 0);
      if (isBotCheck(head, status, textLength) || ((status === 403 || status === 429 || status === 503) && /cloudflare|captcha|bot/i.test(head))) {
        await page.close();
        throw new Blocked(`bot check or CAPTCHA (HTTP ${status})`);
      }
      if (status === 401 || /\/(login|signin|sign-in|auth)\b/i.test(new URL(page.url()).pathname)) {
        await page.close();
        throw new Blocked('the site asks for a login');
      }
      if (status >= 500 && attempt === 1) { await page.close(); continue; }
      if (status >= 400) { await page.close(); throw new Error(`HTTP ${status}`); }
      if (full) {
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
        if (settle) await page.waitForTimeout(settle);
      }
      return { page, resp, status, finalUrl: page.url() };
    } catch (e) {
      await page.close().catch(() => {});
      if (e instanceof Blocked) throw e;
      if (attempt === 2) throw new Error(e.message.split('\n')[0]);
    }
  }
  throw new Error('could not load');
}

/** Download a file (logo or sprite) through the browser, so robots, proxy and certificates match (retried once). */
async function download(url) {
  if (url.startsWith('data:')) {
    const m = url.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    if (!m) throw new Error('unreadable data URL');
    const body = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]), 'utf8');
    return { body, type: m[1] || '' };
  }
  const { page, resp } = await visit(url);
  try {
    return { body: await resp.body(), type: (resp.headers()['content-type'] || '').split(';')[0].trim() };
  } finally {
    await page.close().catch(() => {});
  }
}

/* ------------------------------------------------- step 1: the website */
const NOT_COMPANY = /(^|\.)(eu-startups\.com|linkedin\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|youtu\.be|tiktok\.com|crunchbase\.com|dealroom\.co|pitchbook\.com|wikipedia\.org|medium\.com|github\.com|bit\.ly|t\.co|google\.[a-z.]+|apple\.com|europa\.eu|techcrunch\.com|sifted\.eu|tech\.eu|bloomberg\.com|reuters\.com|ft\.com|doubleclick\.net|prnewswire\.com|businesswire\.com|globenewswire\.com|wa\.me|whatsapp\.com|t\.me|reddit\.com|pinterest\.[a-z]+|mailto)$/i;

async function findWebsite(card) {
  const { page } = await visit(card.link);
  try {
    return await page.evaluate(({ name, skip }) => {
      const notCompany = new RegExp(skip, 'i');
      const norm = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const want = norm(name);
      // Not share buttons, related posts, newsletter boxes or ads. Only the elements between the link
      // and the article container count (the page's <body> class can contain the post's own slug).
      const EXCLUDE = '.td-post-sharing, .td-social-sharing, .sharedaddy, .jp-relatedposts, [class*="share" i], [class*="related" i], [class*="newsletter" i], [class*="banner" i], ' +
        '.td-a-rec, .td-a-ad, .adsbygoogle, [class*="advert" i], [id*="advert" i], [class*="sponsor" i], [id^="ad-" i], [id^="ads-" i], [class^="ad-" i], [class*=" ad-" i], aside, footer';
      const usable = (a, box) => {
        for (let n = a; n && n !== box; n = n.parentElement) if (n.matches(EXCLUDE)) return false;
        try { const u = new URL(a.href); return /^https?:$/.test(u.protocol) && !notCompany.test(u.hostname); } catch { return false; }
      };
      const text = (a) => norm(a.textContent);
      const onName = (a) => text(a).length > 2 && (text(a) === want || text(a).includes(want) || want.includes(text(a)));
      // The article body first (EU-Startups' content blocks), then the article element.
      const containers = [...document.querySelectorAll('.tdb_single_content .tdb-block-inner, .td-post-content, article .entry-content, .entry-content, article')];
      for (const box of containers) {
        const links = [...box.querySelectorAll('a[href]')].filter((a) => usable(a, box));
        // The link on the company's name in bold (EU-Startups' house style), then any link on its name.
        const bold = links.find((a) => (a.closest('strong, b') || a.querySelector('strong, b')) && onName(a));
        const named = bold || links.find(onName);
        if (named) return { url: named.href, how: bold ? 'link on the company name in bold' : 'link on the company name' };
      }
      return null;
    }, { name: card.name, skip: NOT_COMPANY.source });
  } finally {
    await page.close().catch(() => {});
  }
}

/* ------------------------------------------------- step 2: the logo */
/** Runs inside the startup's page. Returns logo candidates in the order the rules ask for. */
function findLogoInPage(startupName) {
  const LOGO = /logo/i;
  const BAD = /(cookie|consent|gdpr|onetrust|cookiebot|usercentrics|didomi|cmp-|partner|client|customer|investor|press|featured|trusted|backed|award|testimonial|sponsor|marquee|ticker|carousel|slider|swiper|footer|newsletter|badge|language|lang-switch|switcher|ls_button)/i;
  // Interface icons are never the logo, unless they say "logo" themselves.
  const UI_ICON = /(^|[\s_-])(icon|arrow|chevron|caret|menu|burger|hamburger|close|search|flag|toggle|dropdown|skip|social|play|cart|user|account)([\s_-]|$)/i;
  const logoSized = (el) => { const r = el.getBoundingClientRect(); return r.width >= 12 && r.height >= 8 && r.width <= 800 && r.height <= 220; };
  const token = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const nameBits = token(startupName).split(/[^a-z0-9]+/).filter((t) => t.length > 2);
  const out = [];
  const seen = new Set();
  const abs = (u) => { try { return new URL(u, document.baseURI).href; } catch { return ''; } };
  const own = (el) => [el.getAttribute('class'), el.id, el.getAttribute('alt'), el.getAttribute('src'), el.getAttribute('data-src'), el.getAttribute('aria-label'), el.getAttribute('title'), el.getAttribute('data-framer-name')].filter(Boolean).join(' ');
  const visible = (el) => {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width >= 12 && r.height >= 8 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.05;
  };
  // Page-level classes (on <html> and <body>) say nothing about one element, so the walk stops below them.
  const badAround = (el, stop) => {
    for (let n = el; n && n !== stop && n !== document.body && n !== document.documentElement; n = n.parentElement) if (BAD.test(((n.getAttribute && n.getAttribute('class')) || '') + ' ' + (n.id || ''))) return true;
    return false;
  };
  const logoAround = (el, stop) => {
    for (let n = el; n && n !== stop.parentElement && n !== document.body; n = n.parentElement) if (LOGO.test(own(n))) return true;
    return false;
  };
  const home = (a) => {
    if (!a) return false;
    try {
      if ((a.getAttribute('href') || '').includes('#') || /skip/i.test(a.getAttribute('class') || '')) return false; // skip links
      const u = new URL(a.getAttribute('href'), location.href);
      const here = new URL(location.href);
      if (u.hostname.replace(/^www\./, '') !== here.hostname.replace(/^www\./, '')) return false;
      return /^\/?(index\.html?)?$/.test(u.pathname) || /^\/[a-z]{2}([-_][a-z]{2})?\/?$/i.test(u.pathname) || u.pathname.replace(/\/$/, '') === here.pathname.replace(/\/$/, '');
    } catch { return false; }
  };
  const pickSrcset = (ss) => {
    if (!ss) return '';
    const parts = ss.split(',').map((s) => s.trim().split(/\s+/)).filter((p) => p[0]);
    parts.sort((a, b) => (parseFloat(b[1]) || 1) - (parseFloat(a[1]) || 1));
    return parts.length ? parts[0][0] : '';
  };
  const imgUrls = (img) => {
    const urls = [];
    const pic = img.closest('picture');
    if (pic) for (const s of pic.querySelectorAll('source')) {
      const u = pickSrcset(s.getAttribute('srcset') || s.getAttribute('data-srcset'));
      if (u) urls.push(abs(u));
    }
    const placeholder = (u) => !u || /^data:image\/(gif|png);base64,[a-z0-9+/=]{0,400}$/i.test(u) || /blank|spacer|placeholder|transparent\.(gif|png)/i.test(u);
    for (const a of ['data-src', 'data-lazy-src', 'data-original', 'data-lazy', 'data-url']) if (img.getAttribute(a)) urls.push(abs(img.getAttribute(a)));
    for (const a of ['data-srcset', 'data-lazy-srcset', 'srcset']) if (img.getAttribute(a)) urls.push(abs(pickSrcset(img.getAttribute(a))));
    if (!placeholder(img.currentSrc)) urls.push(img.currentSrc);
    if (!placeholder(img.getAttribute('src'))) urls.push(abs(img.getAttribute('src')));
    const uniq = [...new Set(urls.filter((u) => u && !placeholder(u)))];
    uniq.sort((a, b) => (/\.svg(\?|#|$)|^data:image\/svg/i.test(b) ? 1 : 0) - (/\.svg(\?|#|$)|^data:image\/svg/i.test(a) ? 1 : 0)); // SVG first
    return uniq;
  };
  const add = (rule, el, extra) => {
    const key = (extra.urls || []).join('|') || el;
    if (seen.has(key)) return;
    seen.add(key);
    const words = token([own(el), el.closest('a') && el.closest('a').getAttribute('aria-label'), el.closest('a') && el.closest('a').getAttribute('title')].filter(Boolean).join(' '));
    out.push({ rule, kind: el.tagName.toLowerCase() === 'svg' ? 'svg' : extra.kind || 'img', urls: extra.urls || [], index: out.length,
      inHomeLink: home(el.closest('a[href]')), namesStartup: nameBits.some((b) => words.includes(b)),
      label: (el.getAttribute('alt') || el.getAttribute('aria-label') || el.getAttribute('title') || '').slice(0, 80),
      box: (() => { const r = el.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })(),
      svgId: el.tagName.toLowerCase() === 'svg' ? (el.dataset.logoProbe = String(out.length)) : null });
  };

  // The header: header/nav-like elements near the top of the page, not inside a footer.
  const roots = [...document.querySelectorAll('header, [role="banner"], nav, #header, .header, [class*="header" i], [id*="header" i], [class*="navbar" i], [class*="nav-bar" i], [class*="topbar" i], [class*="masthead" i], ' +
    '[data-framer-name*="nav" i], [data-framer-name*="header" i], [data-framer-name*="menu" i], [data-framer-name*="topbar" i]')]
    .filter((el) => el !== document.documentElement && el !== document.body && !el.closest('footer') && el.getBoundingClientRect().top < 300 && !BAD.test((el.getAttribute('class') || '') + ' ' + el.id));
  const outer = roots.filter((r) => !roots.some((o) => o !== r && o.contains(r)));
  // No header element (common on site builders): the top strip of the page stands in for it.
  const topStrip = outer.length ? null : document.body;
  if (topStrip) outer.push(topStrip);
  const inTop = (el) => !topStrip || (el.getBoundingClientRect().top < 160 && !el.closest('footer'));
  const marks = (root) => [...root.querySelectorAll('img, svg')].filter((el) => !(el.tagName.toLowerCase() === 'svg' && el.parentElement && el.parentElement.closest('svg')) && inTop(el));

  const uiIcon = (el) => UI_ICON.test(own(el)) && !LOGO.test(own(el));
  // a. img or svg in the header that says "logo"
  for (const root of outer) for (const el of marks(root)) {
    if (!visible(el) || !logoSized(el) || uiIcon(el) || badAround(el, root) || !logoAround(el, root)) continue;
    add('a', el, { urls: el.tagName.toLowerCase() === 'img' ? imgUrls(el) : [] });
  }
  // b. img or svg inside the header link to the homepage
  for (const root of outer) for (const a of root.querySelectorAll('a[href]')) {
    if (!home(a) || badAround(a, root)) continue;
    for (const el of marks(a)) if (visible(el) && logoSized(el) && !uiIcon(el)) add('b', el, { urls: el.tagName.toLowerCase() === 'img' ? imgUrls(el) : [] });
  }
  // c. CSS background image on a header element with "logo" in its class or id
  for (const root of outer) for (const el of [root, ...root.querySelectorAll('*')]) {
    if (!LOGO.test((el.getAttribute('class') || '') + ' ' + el.id) || !visible(el) || !logoSized(el) || badAround(el, root)) continue;
    const bg = getComputedStyle(el).backgroundImage;
    const m = bg && bg.match(/url\(["']?([^"')]+)["']?\)/);
    if (m) add('c', el, { kind: 'bg', urls: [abs(m[1])] });
  }
  // d. JSON-LD: the organisation's own logo
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    let data;
    try { data = JSON.parse(s.textContent); } catch { continue; }
    const stack = [data];
    while (stack.length) {
      const o = stack.pop();
      if (!o || typeof o !== 'object') continue;
      if (Array.isArray(o)) { stack.push(...o); continue; }
      if (o['@graph']) stack.push(o['@graph']);
      const types = [].concat(o['@type'] || []).join(' ');
      if (/Organization|Corporation|LocalBusiness|Brand/i.test(types) && o.logo) {
        const name = token(o.name || ''), url = String(o.url || '');
        const same = !url || new URL(url, location.href).hostname.replace(/^www\./, '') === location.hostname.replace(/^www\./, '');
        if (same || nameBits.some((b) => name.includes(b))) {
          const l = o.logo;
          const u = typeof l === 'string' ? l : l && (l.url || l.contentUrl || (l['@id'] && /^https?:/.test(l['@id']) ? l['@id'] : ''));
          if (u) add('d', document.documentElement, { kind: 'jsonld', urls: [abs(u)] });
        }
      }
      for (const v of Object.values(o)) if (v && typeof v === 'object') stack.push(v);
    }
  }
  // e. apple-touch-icon, then the largest favicon
  const icons = [...document.querySelectorAll('link[rel~="apple-touch-icon"], link[rel~="apple-touch-icon-precomposed"], link[rel~="icon"], link[rel="shortcut icon"]')]
    .map((l) => ({ href: abs(l.getAttribute('href')), apple: /apple/i.test(l.rel), size: Math.max(0, ...(l.getAttribute('sizes') || '').split(/\s+/).map((s) => parseInt(s, 10) || 0)), svg: /svg/i.test(l.type || l.getAttribute('href')) }))
    .filter((i) => i.href);
  icons.sort((x, y) => (y.apple - x.apple) || (y.svg - x.svg) || (y.size - x.size));
  for (const i of icons) add('e', document.documentElement, { kind: 'icon', urls: [i.href] });
  return out;
}

/** Runs inside the page: a standalone copy of an inline SVG, with the page's styles and <use> targets brought in. */
async function serializeSvgInPage(probeId) {
  const svg = document.querySelector(`svg[data-logo-probe="${probeId}"]`);
  if (!svg) return null;
  const clone = svg.cloneNode(true);
  const PROPS = ['fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'opacity', 'visibility',
    'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'stop-color', 'stop-opacity'];
  const copyStyles = (from, to, root) => {
    const a = [from, ...from.querySelectorAll('*')], b = [to, ...to.querySelectorAll('*')];
    a.forEach((o, i) => {
      if (!b[i]) return;
      const cs = getComputedStyle(o);
      const style = PROPS.map((p) => `${p}:${cs.getPropertyValue(p)}`);
      if (o !== root && cs.display === 'none') style.push('display:none');
      b[i].setAttribute('style', style.join(';'));
    });
  };
  copyStyles(svg, clone, svg);
  const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
  const have = (id) => clone.querySelector(`[id="${CSS.escape(id)}"]`);
  const bring = (el) => { const c = el.cloneNode(true); copyStyles(el, c, null); defs.appendChild(c); };
  // <use href="#id"> and <use href="sprite.svg#id">
  for (const use of clone.querySelectorAll('use')) {
    const ref = use.getAttribute('href') || use.getAttribute('xlink:href') || '';
    const [file, id] = ref.split('#');
    if (!id || have(id)) continue;
    if (!file) { const el = document.getElementById(id); if (el) bring(el); continue; }
    try {
      const text = await (await fetch(new URL(file, document.baseURI))).text();
      const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      const el = doc.getElementById(id);
      if (el) { defs.appendChild(document.importNode(el, true)); use.setAttribute('href', '#' + id); use.removeAttribute('xlink:href'); }
    } catch { /* leave it */ }
  }
  // url(#gradient) and friends defined elsewhere on the page
  for (const el of [clone, ...clone.querySelectorAll('*')]) {
    for (const m of (el.getAttribute('style') || '').concat(' ', ['fill', 'stroke', 'mask', 'clip-path', 'filter'].map((a) => el.getAttribute(a) || '').join(' ')).matchAll(/url\(["']?#([^"')]+)["']?\)/g)) {
      if (!have(m[1])) { const ref = document.getElementById(m[1]); if (ref) bring(ref); }
    }
  }
  if (defs.childNodes.length) clone.insertBefore(defs, clone.firstChild);
  const r = svg.getBoundingClientRect();
  if (!clone.getAttribute('viewBox')) {
    let box = null;
    try { box = svg.getBBox(); } catch { /* not rendered */ }
    clone.setAttribute('viewBox', box && box.width ? `${box.x} ${box.y} ${box.width} ${box.height}` : `0 0 ${Math.round(r.width)} ${Math.round(r.height)}`);
  }
  clone.setAttribute('width', String(Math.round(r.width)));
  clone.setAttribute('height', String(Math.round(r.height)));
  clone.removeAttribute('data-logo-probe');
  clone.querySelectorAll('[data-logo-probe]').forEach((e) => e.removeAttribute('data-logo-probe'));
  clone.querySelectorAll('script, foreignObject').forEach((e) => e.remove());
  for (const el of [clone, ...clone.querySelectorAll('*')]) for (const a of [...el.attributes]) if (/^on/i.test(a.name)) el.removeAttribute(a.name);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  return { svg: new XMLSerializer().serializeToString(clone), usesText: !!clone.querySelector('text') };
}

/** Render an image in a blank page: is it a real picture, and does it need a dark background? */
async function analyse(body, type) {
  const page = await context.newPage();
  try {
    const src = `data:${type || 'image/png'};base64,${body.toString('base64')}`;
    return await page.evaluate(async (s) => {
      const img = new Image();
      img.src = s;
      try { await img.decode(); } catch { return { ok: false, why: 'the file is not a readable image' }; }
      const w0 = img.naturalWidth || 300, h0 = img.naturalHeight || 150;
      const W = 320, H = Math.max(1, Math.min(640, Math.round(W * h0 / w0)));
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, W, H);
      let d;
      try { d = g.getImageData(0, 0, W, H).data; } catch { return { ok: true, w: img.naturalWidth, h: img.naturalHeight, bg: 'light', note: 'tone not measured' }; }
      let opaque = 0, lum = 0, edgeN = 0, edgeOpaque = 0, edgeLum = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4, a = d[i + 3] / 255;
        const L = (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
        if (a > 0.5) { opaque++; lum += L; }
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) { edgeN++; if (a > 0.5) { edgeOpaque++; edgeLum += L; } }
      }
      if (opaque < W * H * 0.005) return { ok: false, why: 'the image is empty or fully transparent' };
      const mean = lum / opaque;
      // A logo with its own solid background keeps it; otherwise light logos get a dark background.
      const solid = edgeOpaque / edgeN > 0.9;
      const bg = solid ? (edgeLum / edgeOpaque > 0.5 ? 'light' : 'dark') : (mean > 0.8 ? 'dark' : 'light');
      return { ok: true, w: img.naturalWidth, h: img.naturalHeight, bg, mean: Math.round(mean * 100) / 100, solid };
    }, src);
  } finally {
    await page.close().catch(() => {});
  }
}

const EXT = { 'image/svg+xml': 'svg', 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/avif': 'avif', 'image/x-icon': 'ico', 'image/vnd.microsoft.icon': 'ico' };
function typeOf(url, type, body) {
  if (EXT[type]) return type;
  const head = body.slice(0, 300).toString('utf8');
  if (/<svg[\s>]/i.test(head) || /\.svg(\?|#|$)/i.test(url)) return 'image/svg+xml';
  if (body[0] === 0x89 && body[1] === 0x50) return 'image/png';
  if (body.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  if (body[0] === 0xff && body[1] === 0xd8) return 'image/jpeg';
  if (body[0] === 0 && body[1] === 0 && body[2] === 1) return 'image/x-icon';
  return '';
}
const cleanSvg = (text) => text.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '');

async function findLogo(card, website) {
  // The article's address, tried as https first when it says http (same site, secure connection).
  let opened;
  if (/^http:\/\//i.test(website)) {
    try { opened = await visit(website.replace(/^http:/i, 'https:'), { full: true, settle: 1500 }); } catch (e) { if (e instanceof Blocked) throw e; }
  }
  const { page, finalUrl } = opened || await visit(website, { full: true, settle: 1500 });
  try {
    const found = await page.evaluate(findLogoInPage, card.name);
    if (DEBUG) for (const f of found) console.log(`    candidate ${f.rule} ${f.kind} ${JSON.stringify(f.box)} home:${f.inHomeLink} name:${f.namesStartup} "${f.label}" ${(f.urls[0] || '').slice(0, 90)}`);
    // Within each rule, prefer the mark in the homepage link and the one that names the startup; then the page's order.
    const rank = { a: 0, b: 1, c: 2, d: 3, e: 4 };
    found.sort((x, y) => (rank[x.rule] - rank[y.rule]) || (y.inHomeLink - x.inHomeLink) || (y.namesStartup - x.namesStartup) || (x.index - y.index));
    const tried = [];
    for (const cand of found) {
      const options = [];
      if (cand.kind === 'svg') {
        const s = await page.evaluate(serializeSvgInPage, cand.svgId);
        if (s) options.push({ body: Buffer.from(cleanSvg(s.svg), 'utf8'), type: 'image/svg+xml', from: 'inline SVG in the header', usesText: s.usesText });
      } else {
        for (const u of cand.urls) {
          if (/eu-startups\.com/i.test(hostOf(u))) continue; // never EU-Startups' own logo
          try {
            const got = await download(u);
            const t = typeOf(u, got.type, got.body);
            if (!t) { tried.push(`${u}: not an image`); continue; }
            options.push({ body: t === 'image/svg+xml' ? Buffer.from(cleanSvg(got.body.toString('utf8')), 'utf8') : got.body, type: t, from: u });
            break; // the first (best) URL that downloads
          } catch (e) { tried.push(`${u}: ${e.message.split('\n')[0].replace(/^page\.goto: /, '')}`); }
        }
      }
      for (const o of options) {
        const a = await analyse(o.body, o.type);
        if (!a.ok) { tried.push(`${o.from}: ${a.why}`); continue; }
        if (cand.rule !== 'e' && o.type !== 'image/svg+xml' && a.w && a.w < 40) { tried.push(`${o.from}: too small (${a.w}px)`); continue; }
        return { ...o, rule: cand.rule, analysis: a, finalUrl, candidate: cand, tried };
      }
    }
    return { rule: null, finalUrl, tried, candidates: found.length };
  } finally {
    await page.close().catch(() => {});
  }
}

/* ------------------------------------------------------------ main */
const RULE_TEXT = { a: 'header logo', b: 'header homepage link', c: 'header CSS background', d: 'JSON-LD logo', e: 'touch icon / favicon' };

const { blocks, cards } = readCards();
let todo = cards.filter((c) => FORCE || !String(c.image || '').startsWith(LOGO_WEB + '/'));
if (ONLY.length) todo = todo.filter((c) => ONLY.includes(c.name.toLowerCase()));
if (LIMIT) todo = todo.slice(0, LIMIT);
console.log(`${todo.length} card(s) to do, as ${UA}`);
fs.mkdirSync(LOGO_DIR, { recursive: true });
await open();

const rows = [];
for (const card of todo) {
  const row = { name: card.name, article: card.link, website: '', source: '', status: 'needs manual check', note: '' };
  rows.push(row);
  process.stdout.write(`\n${card.name}\n`);
  try {
    // 1. The website, from the EU-Startups article
    let site;
    try { site = await findWebsite(card); } catch (e) { row.note = `EU-Startups article not read: ${e.message}`; console.log('  ' + row.note); continue; }
    if (!site) { row.note = 'the article has no link to the company’s website'; console.log('  ' + row.note); continue; }
    row.website = site.url;
    console.log(`  website: ${site.url} (${site.how})` + (card.website && hostOf(card.website) !== hostOf(site.url) ? `; the card had ${card.website}` : ''));
    if (WEBSITES_ONLY) { row.status = 'website only'; continue; }

    // 2. The logo, from the website
    let logo;
    try { logo = await findLogo(card, site.url); } catch (e) { row.note = `website not read: ${e.message}`; console.log('  ' + row.note); continue; }
    if (!logo.rule) {
      row.note = `no usable logo (${logo.candidates} candidate${logo.candidates === 1 ? '' : 's'})` + (logo.tried.length ? ': ' + logo.tried.slice(0, 3).join('; ') : '');
      console.log('  ' + row.note);
      continue;
    }

    // 3. Save it and point the card at it
    const ext = EXT[logo.type] || 'png';
    const file = `${slugify(card.name)}.${ext}`;
    for (const old of fs.readdirSync(LOGO_DIR)) if (old.startsWith(slugify(card.name) + '.') && old !== file) fs.unlinkSync(path.join(LOGO_DIR, old));
    fs.writeFileSync(path.join(LOGO_DIR, file), logo.body);
    row.source = `${RULE_TEXT[logo.rule]}: ${logo.from}`;
    row.status = logo.rule === 'e' ? 'fallback icon' : 'found';
    row.note = [logo.analysis.solid ? 'has its own background' : '', logo.usesText ? 'SVG uses text, check the font' : '', logo.candidate.label ? `labelled "${logo.candidate.label}"` : ''].filter(Boolean).join('; ');
    setFields(blocks, card, {
      ...(card.website ? {} : { website: site.url }),
      image: `${LOGO_WEB}/${file}`,
      image_source: `${row.status === 'found' ? 'logo' : 'icon'} from ${hostOf(logo.finalUrl)} (${RULE_TEXT[logo.rule]})`,
      image_bg: logo.analysis.bg
    });
    fs.writeFileSync(CARDS, blocks.join('\n\n'));
    console.log(`  ${row.status}: ${file} (${RULE_TEXT[logo.rule]}, ${logo.analysis.w || '?'}×${logo.analysis.h || '?'}, ${logo.analysis.bg} background) from ${logo.from}`);
  } catch (e) {
    row.note = `error: ${e.message}`;
    console.log('  ' + row.note);
  }
}
await browser.close();

/* ------------------------------------------------------------ report */
if (!WEBSITES_ONLY) {
  const esc = (s) => String(s || '').replace(/\|/g, '\\|');
  const old = fs.existsSync(REPORT) ? fs.readFileSync(REPORT, 'utf8') : '';
  const kept = [...old.matchAll(/^\| (?!Startup \||---)(.+?) \| (.*?) \| (.*?) \| (.*?) \| (.*?) \|$/gm)]
    .map((m) => ({ name: m[1].replace(/\\\|/g, '|'), website: m[2], source: m[3], status: m[4], note: m[5] }))
    .filter((r) => !rows.some((n) => n.name === r.name));
  const all = [...kept, ...rows].sort((a, b) => cards.findIndex((c) => c.name === a.name) - cards.findIndex((c) => c.name === b.name));
  const lines = [
    '# Startup logos for the Explore cards',
    '',
    `Made by \`scripts/fetch-logos.mjs\`, last run ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC. Logos are saved in \`assets/img/logos/\`.`,
    '',
    '| Startup | Website found | Logo source | Status | Note |',
    '| --- | --- | --- | --- | --- |',
    ...all.map((r) => `| ${esc(r.name)} | ${esc(r.website) || '—'} | ${esc(r.source) || '—'} | ${esc(r.status)} | ${esc(r.note)} |`),
    '',
    '## Needs manual check',
    ''
  ];
  const manual = all.filter((r) => r.status === 'needs manual check');
  lines.push(...(manual.length ? manual.map((r) => `- **${r.name}**: ${r.note || 'no logo found'}. Article: ${cards.find((c) => c.name === r.name)?.link || ''}`) : ['None.']));
  fs.writeFileSync(REPORT, lines.join('\n') + '\n');
  console.log(`\nReport: ${path.relative(ROOT, REPORT)}`);
}
const count = (s) => rows.filter((r) => r.status === s).length;
console.log(`Done: ${count('found')} found, ${count('fallback icon')} fallback icon, ${count('needs manual check')} need a manual check` + (WEBSITES_ONLY ? `, ${count('website only')} websites read` : '') + '.');
