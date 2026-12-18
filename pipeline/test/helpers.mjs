/*
 * Test helpers. Everything here is made up: invented companies on .example
 * domains and synthetic feeds, so the tests need no network, no API key and
 * no real article text.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const tmpDir = (name) => fs.mkdtempSync(path.join(os.tmpdir(), `uptodate-${name}-`));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** A WordPress-style RSS feed. items: { title, link, date, categories, html } */
export function wpFeed(items) {
  const body = items.map((it) => `
    <item>
      <title>${esc(it.title)}</title>
      <link>${it.link}</link>
      <guid isPermaLink="false">${it.link}</guid>
      <pubDate>${new Date(it.date + 'T09:00:00Z').toUTCString()}</pubDate>
      ${(it.categories || []).map((c) => `<category><![CDATA[${c}]]></category>`).join('\n      ')}
      <description><![CDATA[${it.summary || ''}]]></description>
      <content:encoded><![CDATA[${it.html}<p>The post ${esc(it.title)} appeared first on Example News.</p>]]></content:encoded>
    </item>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel><title>Example</title><link>https://news.example/</link>${body}
  </channel>
</rss>`;
}

/** A Google News sitemap. items: { title, link, date, keywords } */
export function newsSitemap(items) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:n="http://www.google.com/schemas/sitemap-news/0.9">
${items.map((it) => `  <url><loc>${it.link}</loc><n:news><n:publication><n:name>Example</n:name><n:language>en</n:language></n:publication>
    <n:publication_date>${it.date}T08:00:00+00:00</n:publication_date><n:title>${esc(it.title)}</n:title><n:keywords>${it.keywords || ''}</n:keywords></n:news></url>`).join('\n')}
</urlset>`;
}

/** An article page with JSON-LD, like many news sites. */
export function articlePage(title, paragraphs, links = []) {
  const body = paragraphs.join('\n\n');
  return `<!doctype html><html><head><title>${esc(title)}</title>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: title, articleBody: body })}</script>
</head><body><nav><a href="/">Home</a></nav><article><h1>${esc(title)}</h1>
${paragraphs.map((p) => `<p>${esc(p)}</p>`).join('\n')}
${links.map((l) => `<p><a href="${l}">${l}</a></p>`).join('\n')}
</article><footer>Footer text</footer></body></html>`;
}

/** A stand-in for PoliteClient that serves fixed responses by URL. */
export function fakeClient(pages) {
  return {
    userAgent: 'UptoDateBot/1.0',
    requests: 0,
    asked: [],
    async get(url) {
      this.requests++;
      this.asked.push(url);
      if (!(url in pages)) throw Object.assign(new Error('HTTP 404'), { status: 404, reason: 'http' });
      const page = pages[url];
      if (page instanceof Error) throw page;
      return { url, status: 200, contentType: 'text/xml', text: page };
    },
    async allowed() { return true; },
    async waitTurn() { this.requests++; }
  };
}

/** A company block as the model would return it. */
export function company(over = {}) {
  return {
    name: 'Example Co', is_startup: true, website: null, hq_city: 'Lisbon', hq_country: 'PT', founded: 2023, team_size: 12,
    founders: [{ name: 'Ana Example', role: 'CEO' }], industry: 'climate', tags: ['maps'],
    tagline: 'Street-level heat maps for city planners', about: 'Builds heat maps for cities. Planners use them to place shade and trees.',
    ...over
  };
}

export function round(over = {}) {
  return { stage: 'Seed', amount_millions: 4, currency: 'EUR', investors: [{ name: 'Harbour Example Ventures', lead: true, type: 'VC firm', city: 'Porto', country: 'PT' }], ...over };
}
