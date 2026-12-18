/*
 * Settings for the daily tracker. Everything a maintainer is likely to tune
 * lives here: the sources, the per-run limits, what counts as Europe, and the
 * fixed lists (stages, industries, investor types) the extraction must use.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const PATHS = {
  tracker: path.join(ROOT, 'data', 'tracker.json'),
  lastRun: path.join(ROOT, 'data', 'last-run.json'),
  overrides: path.join(ROOT, 'data', 'overrides.json'),
  dataJs: path.join(ROOT, 'assets', 'js', 'data.js'),
  images: path.join(ROOT, 'assets', 'img', 'startups'),
  imagesWeb: 'assets/img/startups' // how data.js refers to them
};

/* ---------------------------------------------------------------- crawler */

/** Product token matched against robots.txt groups. */
export const BOT_NAME = 'UptoDateBot';
/**
 * The User-Agent sent with every request. Set CRAWLER_CONTACT (a URL or an
 * email address) so site owners can reach whoever runs the tracker. It is left
 * out when unset rather than guessed.
 */
export function userAgent(contact = process.env.CRAWLER_CONTACT) {
  const c = String(contact || '').trim();
  return c ? `${BOT_NAME}/1.0 (+${c})` : `${BOT_NAME}/1.0`;
}

export const LIMITS = {
  minDelayMs: 5000,          // between two requests to the same host (robots.txt Crawl-delay wins if longer)
  timeoutMs: 25000,          // per request
  maxBytes: 3_000_000,       // ignore larger responses
  maxArticlePagesPerHost: 8, // article pages opened per run, per news site
  maxExtractions: 40,        // Claude calls per run (a backfill raises this)
  maxMinutes: Number(process.env.TRACKER_MAX_MINUTES) || 45, // then the remaining articles wait for the next run
  maxImages: 20,             // website screenshots per run
  maxItemAgeDays: 10,        // ignore feed items older than this (not during a backfill)
  forgetSeenAfterDays: 180,  // how long processed article ids are remembered
  articleChars: 14000        // article text sent for extraction
};

/*
 * Sources. `kind` picks the reader:
 *   wp-feed       a WordPress RSS feed (full text in content:encoded when the site provides it)
 *   news-sitemap  a Google News sitemap (titles only, so funding-looking article pages are opened)
 * `pageable`     feed supports ?paged=N, used by --backfill
 * `allItems`     every item is a funding story (no title pre-filter)
 * `skipCategories` items in these feed categories are skipped (members-only posts)
 */
export const SOURCES = [
  {
    id: 'eu-startups-funding', name: 'EU-Startups', home: 'https://www.eu-startups.com/',
    kind: 'wp-feed', url: 'https://www.eu-startups.com/category/fundin/feed/',
    pageable: true, allItems: true, skipCategories: ['CLUB'], fetchPages: false
  },
  {
    // The main feed is only used for launch stories; funding items repeat the feed above.
    id: 'eu-startups', name: 'EU-Startups', home: 'https://www.eu-startups.com/',
    kind: 'wp-feed', url: 'https://www.eu-startups.com/feed/',
    launchesOnly: true, skipCategories: ['CLUB', 'Funding'], fetchPages: false
  },
  {
    // tech.eu/feed/ is disallowed for crawlers in tech.eu/robots.txt, so the news sitemap
    // that robots.txt advertises is used instead, and free article pages are opened.
    id: 'tech-eu', name: 'Tech.eu', home: 'https://tech.eu/',
    kind: 'news-sitemap', url: 'https://tech.eu/sitemap/news.xml',
    fetchPages: true, skipUrl: /\/(insights|premium|reports)\//i
  },
  {
    id: 'trending-topics', name: 'Trending Topics', home: 'https://www.trendingtopics.eu/',
    kind: 'wp-feed', url: 'https://www.trendingtopics.eu/feed/',
    englishOnly: true, fetchPages: false
  },
  {
    id: 'silicon-canals', name: 'Silicon Canals', home: 'https://siliconcanals.com/',
    kind: 'wp-feed', url: 'https://siliconcanals.com/feed/', fetchPages: false
  }
];

/* -------------------------------------------------------------- extraction */

export const MODEL = process.env.TRACKER_MODEL || 'claude-opus-5-5';
export const EFFORT = process.env.TRACKER_EFFORT || 'low';

export const STAGES = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E+', 'Growth', 'Debt', 'Grant', 'Funding round'];
/** Stages that say nothing precise, so they may merge with any stage of the same round. */
export const VAGUE_STAGES = ['Funding round'];

/** The site's industries. The first ten are the original list; the last three were added for European news. */
export const INDUSTRIES = [
  { slug: 'ai', short: 'AI', name: 'AI & Machine Learning', blurb: 'Agents, models and the tooling that keeps them honest.' },
  { slug: 'devtools', short: 'Dev tools', name: 'Developer Tools', blurb: 'Software that makes shipping software less painful.' },
  { slug: 'fintech', short: 'Fintech', name: 'Fintech', blurb: 'Payments, lending, treasury and the plumbing underneath.' },
  { slug: 'health', short: 'Health', name: 'Health & Bio', blurb: 'Care delivery, diagnostics and biomanufacturing.' },
  { slug: 'climate', short: 'Climate', name: 'Climate & Energy', blurb: 'Storage, grids, carbon and cleaner logistics.' },
  { slug: 'security', short: 'Security', name: 'Security', blurb: 'Identity, secrets and keeping attackers out.' },
  { slug: 'hardware', short: 'Hardware', name: 'Robotics & Hardware', blurb: 'Machines that move, build and measure the physical world.' },
  { slug: 'consumer', short: 'Consumer', name: 'Consumer', blurb: 'Products people choose to use at home and on their phones.' },
  { slug: 'productivity', short: 'Productivity', name: 'Work & Productivity', blurb: 'Tools for planning, meetings and keeping track of people.' },
  { slug: 'education', short: 'Education', name: 'Education', blurb: 'Learning, tutoring and fairer routes into work.' },
  { slug: 'mobility', short: 'Mobility', name: 'Mobility & Transport', blurb: 'Vehicles, logistics and new ways of getting around.' },
  { slug: 'food', short: 'Food', name: 'Food & Agriculture', blurb: 'Farming, food production and what ends up on the plate.' },
  { slug: 'property', short: 'Property', name: 'Property & Construction', blurb: 'Buildings and homes, and the tools to build and run them.' }
];

export const INVESTOR_TYPES = ['VC firm', 'Corporate VC', 'Growth fund', 'Private equity', 'Angel investor', 'Angel network',
  'Accelerator', 'Public fund', 'Family office', 'Bank or lender', 'Other'];

export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'ISK', 'TRY', 'UAH', 'RSD', 'ALL', 'MKD', 'BAM', 'MDL', 'JPY', 'CAD', 'AUD', 'ILS', 'INR', 'CNY', 'SGD'];

/* ------------------------------------------------------------------ Europe */

/**
 * Countries that count as Europe (ISO 3166-1 alpha-2): the EU, Norway, Iceland,
 * Liechtenstein, the UK, Switzerland, the Western Balkans, Ukraine and Moldova,
 * plus the microstates Monaco, Andorra and San Marino. Turkey and Israel are out.
 */
export const EUROPE = {
  AT: 'Austria', BE: 'Belgium', BG: 'Bulgaria', HR: 'Croatia', CY: 'Cyprus', CZ: 'Czechia', DK: 'Denmark',
  EE: 'Estonia', FI: 'Finland', FR: 'France', DE: 'Germany', GR: 'Greece', HU: 'Hungary', IE: 'Ireland',
  IT: 'Italy', LV: 'Latvia', LT: 'Lithuania', LU: 'Luxembourg', MT: 'Malta', NL: 'Netherlands', PL: 'Poland',
  PT: 'Portugal', RO: 'Romania', SK: 'Slovakia', SI: 'Slovenia', ES: 'Spain', SE: 'Sweden',
  NO: 'Norway', IS: 'Iceland', LI: 'Liechtenstein',
  GB: 'United Kingdom', CH: 'Switzerland',
  AL: 'Albania', BA: 'Bosnia and Herzegovina', XK: 'Kosovo', ME: 'Montenegro', MK: 'North Macedonia', RS: 'Serbia',
  UA: 'Ukraine', MD: 'Moldova',
  MC: 'Monaco', AD: 'Andorra', SM: 'San Marino'
};

/** Hosts that are never a startup's own website. */
export const NOT_COMPANY_HOSTS = /(^|\.)(eu-startups\.com|tech\.eu|trendingtopics\.(eu|at)|siliconcanals\.com|maddyness\.com|linkedin\.com|twitter\.com|x\.com|facebook\.com|instagram\.com|youtube\.com|youtu\.be|tiktok\.com|medium\.com|crunchbase\.com|dealroom\.co|pitchbook\.com|techcrunch\.com|sifted\.eu|bloomberg\.com|reuters\.com|ft\.com|wikipedia\.org|github\.com|apple\.com|google\.com|play\.google\.com|bit\.ly|europa\.eu|gov\.uk|bbc\.com|bbc\.co\.uk|prnewswire\.com|businesswire\.com|globenewswire\.com|wsj\.com|cnbc\.com|forbes\.com|substack\.com|eventbrite\.\w+|doubleclick\.net|webrazzigroup\.com)$/i;
