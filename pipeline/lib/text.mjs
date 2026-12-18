/* Small text helpers: HTML to plain text, links, names, slugs and overlap checks. */

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', euro: '€', pound: '£' };

export function decodeEntities(s) {
  return String(s || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : m;
    }
    return ENT[e.toLowerCase()] ?? m;
  });
}

/** Readable plain text from an HTML fragment (paragraph breaks kept). */
export function htmlToText(html) {
  return decodeEntities(String(html || '')
    .replace(/<(script|style|noscript|svg|iframe|form|nav|header|footer|aside|figure)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/blockquote|\/tr)\b[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/ *\n[\n ]*/g, '\n')
    .trim();
}

/** Absolute http(s) links in an HTML fragment, in order, without duplicates. */
export function extractLinks(html, base) {
  const out = [];
  const seen = new Set();
  for (const m of String(html || '').matchAll(/<a\b[^>]*?href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let href;
    try { href = new URL(decodeEntities(m[1]), base).href; } catch { continue; }
    if (!/^https?:/i.test(href) || seen.has(href)) continue;
    seen.add(href);
    out.push({ url: href, text: htmlToText(m[2]).slice(0, 80) });
  }
  return out;
}

/** The main article in a full HTML page, found generically (no per-site selectors). */
export function mainArticle(html, base) {
  let body = '';
  let text = '';
  // 1. schema.org NewsArticle/Article JSON-LD carries the article body on many news sites.
  for (const m of String(html).matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const list = Array.isArray(data) ? data : data['@graph'] || [data];
      for (const o of list) {
        if (o && /Article/i.test(String(o['@type'])) && typeof o.articleBody === 'string' && o.articleBody.length > 200) {
          text = decodeEntities(o.articleBody).replace(/\s+\n/g, '\n').trim();
        }
      }
    } catch { /* ignore malformed blocks */ }
  }
  // 2. The <article> element, else <main>, else <body>, for links (and text if JSON-LD had none).
  const pick = (tag) => {
    const m = String(html).match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*)</${tag}>`, 'i'));
    return m ? m[1] : '';
  };
  body = pick('article') || pick('main') || pick('body') || String(html);
  if (!text) text = htmlToText(body);
  return { text, links: extractLinks(body, base) };
}

const DE = /\b(der|die|das|und|mit|für|ist|nicht|eine|einen|auf|wird|sich|auch|nach|bei|zum|zur|über|wurde|werden|sind|holt|Mio|Mrd)\b/g;
const EN = /\b(the|and|with|for|is|not|a|an|on|will|has|also|after|at|to|over|was|were|are|raises|million|billion)\b/g;
/** Rough language guess for bilingual feeds: 'de' or 'en'. */
export function guessLanguage(text) {
  const t = String(text || '').slice(0, 3000);
  const de = (t.match(DE) || []).length;
  const en = (t.match(EN) || []).length;
  return de > en ? 'de' : 'en';
}

export function stripAccents(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function slugify(s) {
  return stripAccents(s).toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}

const LEGAL = /\b(gmbh|ag|ab|as|asa|aps|a\/s|oy|oyj|ltd|limited|plc|llc|inc|corp|sas|sasu|sarl|sa|srl|spa|s\.p\.a|bv|b\.v|nv|n\.v|se|kg|ug|sp\s*z\s*o\.?o|s\.?r\.?o|d\.?o\.?o|kft|ehf|ou|oü|uab|sia|ltda)\.?$/i;
/** Company name reduced for matching: "Candela AB" and "candela" match. */
export function companyKey(name) {
  let n = stripAccents(name).toLowerCase().replace(/[’']/g, '').trim();
  for (let i = 0; i < 2; i++) n = n.replace(/[,.\s]+$/, '').replace(LEGAL, '').trim();
  return n.replace(/[^a-z0-9]+/g, '');
}

const GENERIC_COMPANY_WORDS = /\s+(bank|technologies|technology|tech|labs?|ai|group|io|app|hq|systems|solutions|software|studios?|holdings?|company|co|global|international|europe)$/i;
/** Company name without trailing generic words: "Monzo Bank" and "Monzo" share "monzo". */
export function coreCompanyKey(name) {
  let n = stripAccents(name).toLowerCase().replace(/[’']/g, '').trim();
  for (let i = 0; i < 3; i++) n = n.replace(/[,.\s]+$/, '').replace(LEGAL, '').trim();
  for (let i = 0; i < 2; i++) {
    const next = n.replace(GENERIC_COMPANY_WORDS, '').trim();
    if (next.replace(/[^a-z0-9]/g, '').length >= 3) n = next;
  }
  return n.replace(/[^a-z0-9]+/g, '');
}

const GENERIC_INVESTOR_WORDS = /\b(capital|ventures?|partners|vc|fund|funds|investments?|equity|group|holdings?|management|advisors|management company|asset management)\b/g;
/** Investor name reduced for matching: "Balderton Capital" and "Balderton" match. */
export function investorKey(name) {
  const base = stripAccents(name).toLowerCase().replace(/[’']/g, '').replace(/\(.*?\)/g, ' ');
  const stripped = base.replace(GENERIC_INVESTOR_WORDS, ' ').replace(/[^a-z0-9]+/g, '');
  return stripped || base.replace(/[^a-z0-9]+/g, '');
}

/** Names that are not a specific investor ("angel investors", "existing investors", ...). */
export function isGenericInvestor(name) {
  const n = stripAccents(name).toLowerCase().trim();
  return !n || n.length < 2 ||
    /^(a |an |the |several |various |other |unnamed |undisclosed |existing |new |private |strategic |institutional |local |international |its |their )?(group of )?(angel|business angel|private|strategic|institutional|existing|new|undisclosed|unnamed|family|individual|international|european|us|uk)?\s*(investors?|angels?|backers?|shareholders?|family offic(e|es)|investor group|syndicate|business angels)$/.test(n) ||
    /^(founders?|management|team|employees|friends and family|crowd(funding)?|the crowd)$/.test(n);
}

/** Hostname without "www.", or '' if the URL is not usable. */
export function domainOf(url) {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return '';
    return u.hostname.toLowerCase().replace(/^www\d?\./, '');
  } catch { return ''; }
}

const words = (s) => stripAccents(s).toLowerCase().replace(/[^a-z0-9€£$%]+/g, ' ').trim().split(/\s+/).filter(Boolean);
/**
 * Phrases of `n` or more words that `mine` shares with `source`.
 * Used to make sure descriptions are written fresh rather than copied.
 */
export function sharedPhrases(mine, source, n = 6) {
  const src = words(source);
  const set = new Set();
  for (let i = 0; i + n <= src.length; i++) set.add(src.slice(i, i + n).join(' '));
  const own = words(mine);
  const hits = [];
  for (let i = 0; i + n <= own.length; i++) {
    const g = own.slice(i, i + n).join(' ');
    if (set.has(g)) hits.push(g);
  }
  // Merge overlapping hits into longer phrases for a readable report.
  const merged = [];
  for (const h of hits) {
    const last = merged[merged.length - 1];
    if (last && last.endsWith(h.split(' ').slice(0, n - 1).join(' '))) merged[merged.length - 1] = last + ' ' + h.split(' ').pop();
    else merged.push(h);
  }
  return merged;
}

export function isoDate(d) {
  const x = d instanceof Date ? d : new Date(d);
  return Number.isNaN(x.getTime()) ? '' : x.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
}
