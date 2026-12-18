/*
 * Source readers. Each turns a feed into a list of items:
 *   { sourceId, sourceName, id, url, title, published, categories, text, links, needsPage }
 * Feeds come first; an article page is opened only when the feed has no text
 * (Tech.eu's news sitemap), only when robots.txt allows it, and never for
 * members-only or premium posts.
 */
import { XMLParser } from 'fast-xml-parser';
import { htmlToText, extractLinks, mainArticle, decodeEntities, guessLanguage, isoDate } from './text.mjs';

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', cdataPropName: false, trimValues: true, processEntities: true, htmlEntities: true });
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const str = (x) => (x == null ? '' : typeof x === 'object' ? String(x['#text'] ?? '') : String(x));

/** Parse a WordPress-style RSS 2.0 feed. */
export function parseWpFeed(body, source) {
  const doc = xml.parse(body);
  const ch = doc && doc.rss && doc.rss.channel;
  if (!ch) throw new Error('not an RSS feed');
  return arr(ch.item).map((it) => {
    const url = str(it.link).trim();
    const html = str(it['content:encoded']) || str(it.description);
    return {
      sourceId: source.id,
      sourceName: source.name,
      id: str(it.guid) || url,
      url,
      title: decodeEntities(str(it.title)).trim(),
      published: isoDate(str(it.pubDate)),
      categories: arr(it.category).map((c) => decodeEntities(str(c)).trim()),
      text: htmlToText(html).replace(/\n?The post .* appeared first on [^.]+\.?\s*$/i, '').replace(/\n?(Der Beitrag|L’article) .* (erschien zuerst auf|est apparu en premier sur) [\s\S]*$/i, '').trim(),
      links: extractLinks(html, url),
      hasFullText: !!str(it['content:encoded']),
      needsPage: false
    };
  });
}

/** Parse a Google News sitemap (titles and dates only). */
export function parseNewsSitemap(body, source) {
  const doc = xml.parse(body);
  const set = doc && doc.urlset;
  if (!set) throw new Error('not a sitemap');
  return arr(set.url).map((u) => {
    const news = u['n:news'] || u['news:news'] || {};
    const url = str(u.loc).trim();
    const kw = str(news['n:keywords'] || news['news:keywords']);
    return {
      sourceId: source.id,
      sourceName: source.name,
      id: url,
      url,
      title: decodeEntities(str(news['n:title'] || news['news:title'])).trim(),
      published: isoDate(str(news['n:publication_date'] || news['news:publication_date'])),
      categories: kw.split(',').map((k) => k.replace(/\(\d+\)/, '').trim()).filter(Boolean),
      text: '',
      links: [],
      hasFullText: false,
      needsPage: true
    };
  });
}

const VERB = /\b(rais(e|es|ed|ing)|secur(e|es|ed|ing)|bag(s|ged)?|land(s|ed)?|clos(e|es|ed)|nab(s|bed)?|grab(s|bed)?|snap(s|ped)? up|pick(s|ed) up|gets?|receives?|attracts?|collects?|sammelt|holt|erhält|bekommt|sichert sich)\b/i;
const AMOUNT = /((€|£|\$|chf|sek|nok|dkk|eur|usd)\s?\d)|(\d[\d.,]*\s?(m|mn|bn|million|billion|mio\.?|mrd\.?)(?![a-z]))/i;
const ROUND = /\b(pre-seed|seed (round|funding|investment)|series [a-h]\b|series-[a-h]-|funding round|financing round|growth round|investment round|venture debt|growth capital|growth equity|finanzierungsrunde|seed-runde|seed-finanzierung)/i;
const MONEY_WORD = /\b(funding|financing|investment|backing|backed by|round|finanzierung|investiert)\b/i;
/** Funding-looking headline: a round word, or a funding verb or noun with an amount. */
export function looksLikeFunding(s) {
  return ROUND.test(s) || ((VERB.test(s) || MONEY_WORD.test(s)) && AMOUNT.test(s));
}
const LAUNCH = /\b(launch(es|ed)?|emerg(e|es|ed) from stealth|out of stealth|comes out of stealth|exits stealth|debut(s|ed)?|unveil(s|ed)?|introduc(es|ed)|startet|lanciert)\b/i;
const NOT_STARTUP_NEWS = /\b(weekly funding round-?up|podcast|webinar|event|summit|job(s)? (board|of the week)|interview:|opinion:|sponsored)\b/i;

/** Decide whether a feed item is worth an extraction call. Returns '' or the reason to skip. */
export function skipReason(item, source, { now = new Date(), maxAgeDays = 10, backfill = false } = {}) {
  if (!item.url || !item.title) return 'no url or title';
  if (source.skipUrl && source.skipUrl.test(item.url)) return 'premium or non-news section';
  const cats = item.categories.map((c) => c.toLowerCase());
  for (const c of source.skipCategories || []) if (cats.includes(c.toLowerCase())) return c === 'CLUB' ? 'members-only (CLUB) post' : `category ${c}`;
  if (/visible for CLUB members only|members[- ]only content/i.test(item.text)) return 'members-only post';
  if (!backfill && item.published) {
    const age = (now - new Date(item.published + 'T00:00:00Z')) / 86400000;
    if (age > maxAgeDays) return 'older than ' + maxAgeDays + ' days';
  }
  if (source.englishOnly && guessLanguage(item.title + ' ' + item.text) === 'de') return 'German duplicate of an English post';
  if (NOT_STARTUP_NEWS.test(item.title)) return 'not a company story';
  if (source.launchesOnly) return LAUNCH.test(item.title) ? '' : 'not a launch story';
  if (source.allItems) return '';
  const head = item.title + ' ' + item.categories.join(' ');
  if (looksLikeFunding(head) || LAUNCH.test(head)) return '';
  return 'not about funding or a launch';
}

/** Read one source: fetch the feed (and backfill pages), returning items. */
export async function readSource(source, client, { backfillPages = 0 } = {}) {
  const urls = [source.url];
  if (source.pageable && backfillPages > 1) {
    for (let p = 2; p <= backfillPages; p++) urls.push(source.url + (source.url.includes('?') ? '&' : '?') + 'paged=' + p);
  }
  const items = [];
  for (const url of urls) {
    const res = await client.get(url, { accept: 'application/rss+xml, application/xml;q=0.9, text/xml;q=0.8' });
    const parsed = source.kind === 'news-sitemap' ? parseNewsSitemap(res.text, source) : parseWpFeed(res.text, source);
    items.push(...parsed);
  }
  return items;
}

const PAYWALL = /(subscribe (now )?to (continue|read)|this (article|content) is (only )?(available|reserved) (to|for) (subscribers|members)|members[- ]only|premium (article|content) for subscribers|paywall-locked|class="[^"]*paywall[^"]*(locked|active))/i;
/** Open an article page for a feed that has no text. Skips anything behind a paywall. */
export async function loadArticlePage(item, client) {
  const res = await client.get(item.url, { accept: 'text/html' });
  const html = res.text;
  const { text, links } = mainArticle(html, res.url);
  if (PAYWALL.test(html) && text.length < 1500) throw Object.assign(new Error('behind a paywall'), { reason: 'paywall' });
  if (text.length < 300) throw Object.assign(new Error('no readable article text'), { reason: 'empty' });
  return { ...item, text, links, needsPage: false, hasFullText: true };
}
