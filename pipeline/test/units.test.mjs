import test from 'node:test';
import assert from 'node:assert/strict';
import { coreCompanyKey, companyKey, investorKey, isGenericInvestor, sharedPhrases, slugify, mainArticle, domainOf } from '../lib/text.mjs';
import { parseWpFeed, parseNewsSitemap, skipReason, looksLikeFunding, loadArticlePage } from '../lib/sources.mjs';
import { validateDeals, extractDeals } from '../lib/extract.mjs';
import { emptyTracker, mergeDeal } from '../lib/store.mjs';
import { parseEcb, toEur, FALLBACK_EUR_PER } from '../lib/fx.mjs';
import { SOURCES } from '../lib/config.mjs';
import { wpFeed, newsSitemap, articlePage, fakeClient, company, round } from './helpers.mjs';

const source = (id) => SOURCES.find((s) => s.id === id);
const NOW = new Date('2026-12-10T08:00:00Z');

test('company and investor names are matched loosely', () => {
  assert.equal(companyKey('Candela AB'), companyKey('candela'));
  assert.equal(coreCompanyKey('Monzo Bank'), coreCompanyKey('Monzo'));
  assert.equal(coreCompanyKey('Heatmap Labs GmbH'), 'heatmap');
  assert.notEqual(coreCompanyKey('Ai'), ''); // too short to strip
  assert.equal(investorKey('Harbour Example Capital'), investorKey('Harbour Example'));
  assert.ok(isGenericInvestor('angel investors'));
  assert.ok(isGenericInvestor('existing investors'));
  assert.ok(!isGenericInvestor('Harbour Example Ventures'));
  assert.equal(slugify('Zürich Ökö & Co.'), 'zurich-oko-and-co');
  assert.equal(domainOf('https://www.lumora.example/about'), 'lumora.example');
});

test('copied phrases are found', () => {
  const article = 'The company builds street level heat maps for city planners across southern Europe.';
  assert.deepEqual(sharedPhrases('Builds street level heat maps for city planners', article), ['builds street level heat maps for city planners']);
  assert.deepEqual(sharedPhrases('Shade planning from street temperature data', article), []);
});

test('an RSS feed becomes items without the feed footer', () => {
  const [item] = parseWpFeed(wpFeed([{ title: 'Lumora raises €4 million', link: 'https://news.example/lumora', date: '2026-12-09', categories: ['Funding', 'Portugal'],
    html: '<p>Lisbon-based <a href="https://lumora.example">Lumora</a> raised money.</p>' }]), source('eu-startups-funding'));
  assert.equal(item.title, 'Lumora raises €4 million');
  assert.equal(item.published, '2026-12-09');
  assert.deepEqual(item.categories, ['Funding', 'Portugal']);
  assert.ok(item.text.includes('Lisbon-based Lumora raised money.'));
  assert.ok(!/appeared first/.test(item.text));
  assert.ok(item.links.some((l) => l.url.startsWith('https://lumora.example')));
});

test('a news sitemap gives items that need their page', () => {
  const [item] = parseNewsSitemap(newsSitemap([{ title: 'Lumora bags €4M Seed', link: 'https://other.example/news/lumora', date: '2026-12-09', keywords: 'Funding (12), Portugal' }]), source('tech-eu'));
  assert.equal(item.needsPage, true);
  assert.deepEqual(item.categories, ['Funding', 'Portugal']);
});

test('the pre-filter keeps funding and launch stories only', () => {
  assert.ok(looksLikeFunding('Lumora raises €4 million to map city heat'));
  assert.ok(looksLikeFunding('Lumora announces nearly $5m round'));
  assert.ok(looksLikeFunding('Lumora closes Series A'));
  assert.ok(!looksLikeFunding('Ten things we learned at a conference'));
  const item = (o) => ({ url: 'https://news.example/x', title: 'Lumora raises €4M', categories: [], text: 'Text', published: '2026-12-09', ...o });
  const tech = source('tech-eu');
  assert.equal(skipReason(item({}), tech, { now: NOW }), '');
  assert.match(skipReason(item({ title: 'Opinion: what founders get wrong' }), tech, { now: NOW }), /not about funding/);
  assert.match(skipReason(item({ published: '2026-11-01' }), tech, { now: NOW }), /^older than/);
  assert.equal(skipReason(item({ published: '2026-11-01' }), tech, { now: NOW, backfill: true }), '');
  assert.match(skipReason(item({ categories: ['CLUB'] }), source('eu-startups-funding'), { now: NOW }), /members-only/);
  assert.match(skipReason(item({ title: 'Lumora erhält 4 Millionen Euro', text: 'Das Startup aus Lissabon hat die Finanzierung für die Karten und die Stadt erhalten.' }), source('trending-topics'), { now: NOW }), /German/);
  assert.match(skipReason(item({ title: 'Lumora raises €4M' }), source('eu-startups'), { now: NOW }), /not a launch/);
  assert.equal(skipReason(item({ title: 'Lumora comes out of stealth' }), source('eu-startups'), { now: NOW }), '');
});

test('article pages are read from JSON-LD, and paywalled pages are left alone', async () => {
  const text = 'Lumora, a Lisbon startup, has raised four million euros. '.repeat(10);
  const page = articlePage('Lumora bags €4M', [text], ['https://lumora.example']);
  const client = fakeClient({ 'https://other.example/news/lumora': page, 'https://other.example/news/locked': '<html><body><div class="paywall-locked">Subscribe to continue reading</div><p>Short teaser.</p></body></html>' });
  const item = await loadArticlePage({ url: 'https://other.example/news/lumora', needsPage: true }, client);
  assert.ok(item.text.includes('Lisbon startup'));
  assert.equal(mainArticle(page, 'https://other.example/').text.includes('Footer text'), false);
  await assert.rejects(loadArticlePage({ url: 'https://other.example/news/locked' }, client), (e) => e.reason === 'paywall');
});

test('validation drops what is not a European startup round', () => {
  const item = { url: 'https://news.example/a', text: 'Lumora, see lumora.example, raised money.', links: [{ url: 'https://lumora.example/' }] };
  const json = {
    deals: [
      { kind: 'funding', debut_launch: false, company: company({ name: 'Lumora', website: 'https://lumora.example' }), round: round({ investors: [{ name: 'angel investors', lead: false, type: 'Angel investor', city: null, country: null }, ...round().investors] }) },
      { kind: 'funding', debut_launch: false, company: company({ name: 'Faraway Inc', hq_country: 'US' }), round: round() },
      { kind: 'funding', debut_launch: false, company: company({ name: 'Old Bank', is_startup: false }), round: round() },
      { kind: 'launch', debut_launch: false, company: company({ name: 'Grownup Co' }), round: null },
      { kind: 'funding', debut_launch: false, company: company({ name: 'No Round' }), round: null },
      { kind: 'funding', debut_launch: false, company: company({ name: 'Elsewhere', website: 'https://not-in-article.example' }), round: round({ amount_millions: 3, currency: null }) }
    ]
  };
  const { deals, dropped } = validateDeals(json, item, { now: NOW });
  assert.deepEqual(deals.map((d) => d.company.name), ['Lumora', 'Elsewhere']);
  assert.equal(deals[0].company.domain, 'lumora.example');
  assert.deepEqual(deals[0].round.investors.map((v) => v.name), ['Harbour Example Ventures']); // "angel investors" is not a name
  assert.equal(deals[1].company.website, null); // website not in the article: not trusted
  assert.equal(deals[1].round.amount, null); // amount without a currency: not trusted
  assert.deepEqual(dropped.map((d) => d.reason), ['headquartered outside Europe (US)', 'not a startup', 'a product launch by an existing company', 'funding story without round details']);
});

test('a description that copies the article is rewritten once, then replaced', async () => {
  const article = 'Lumora builds street level heat maps for city planners in Lisbon and Porto. It raised four million euros.';
  const item = { url: 'https://news.example/b', text: article, links: [] };
  const deal = { kind: 'funding', debut_launch: false, company: company({ name: 'Lumora', tagline: 'Builds street level heat maps for city planners', about: '' }), round: round() };
  const calls = [];
  const good = async (kind) => { calls.push(kind); return kind === 'deals' ? { ok: true, json: { deals: [deal] } } : { ok: true, json: { tagline: 'Heat data that helps cities plan shade', about: 'Measures heat across a city.' } }; };
  let res = await extractDeals(item, good, { now: NOW });
  assert.deepEqual(calls, ['deals', 'rewrite']);
  assert.equal(res.deals[0].company.tagline, 'Heat data that helps cities plan shade');

  const stubborn = async (kind) => (kind === 'deals' ? { ok: true, json: { deals: [deal] } } : { ok: true, json: { tagline: deal.company.tagline, about: '' } });
  res = await extractDeals(item, stubborn, { now: NOW });
  assert.equal(res.deals[0].company.tagline, 'Climate & Energy startup from Lisbon');
  assert.match(res.deals[0].company.descriptionNote, /^replaced: copied phrases/);
});

test('the same round from two sources is one entry with both links', () => {
  const t = emptyTracker();
  const fx = { eurPer: FALLBACK_EUR_PER };
  const deal = (o = {}, r = {}) => ({ kind: 'funding', company: { name: 'Lumora', website: null, domain: null, city: 'Lisbon', country: 'PT', founded: 2023, team: 12, founders: [['Ana Example', 'CEO']], industry: 'climate', tags: [], tagline: 'Heat maps', about: '', ...o },
    round: { stage: 'Seed', amount: 4, currency: 'EUR', investors: [{ name: 'Harbour Example Ventures', lead: true, type: 'VC firm' }], ...r } });
  const item = (n, date) => ({ sourceName: 'Source ' + n, url: 'https://news.example/' + n, title: 'T' + n, published: date });

  assert.equal(mergeDeal(t, deal(), item(1, '2026-12-08'), fx, '2026-12-10'), 'new startup');
  // Another outlet, vaguer stage, the amount in dollars, the investor named slightly differently.
  assert.equal(mergeDeal(t, deal({ name: 'Lumora Labs' }, { stage: 'Funding round', amount: 4.6, currency: 'USD', investors: [{ name: 'Harbour Example', lead: false, type: 'Other' }, { name: 'Second Example Fund', lead: false, type: 'VC firm' }] }), item(2, '2026-12-09'), fx, '2026-12-10'), 'same round');
  assert.equal(t.startups.length, 1);
  const s = t.startups[0];
  assert.equal(s.rounds.length, 1);
  assert.equal(s.rounds[0].stage, 'Seed');
  assert.equal(s.rounds[0].date, '2026-12-08');
  assert.deepEqual(s.rounds[0].sources.map((x) => x.url), ['https://news.example/1', 'https://news.example/2']);
  assert.equal(t.investors.length, 2);
  assert.deepEqual(s.rounds[0].investors.map((v) => v.lead), [true, false]);

  // A Series A half a year later is a new round; a company with the same name in another country is another startup.
  assert.equal(mergeDeal(t, deal({}, { stage: 'Series A', amount: 15 }), item(3, '2027-06-01'), fx, '2027-06-02'), 'new round');
  assert.equal(mergeDeal(t, deal({ country: 'PL', city: 'Warsaw' }), item(4, '2027-06-01'), fx, '2027-06-02'), 'new startup');
  assert.equal(t.startups[1].slug, 'lumora-2');
});

test('ECB rates are parsed and used for conversions', () => {
  const xml = `<gesmes:Envelope><Cube><Cube time='2026-12-09'>${['USD 1.16', 'GBP 0.87', 'CHF 0.93', 'SEK 11', 'NOK 11.7', 'DKK 7.46', 'PLN 4.25', 'CZK 24.3', 'HUF 385', 'RON 5.08'].map((x) => `<Cube currency='${x.split(' ')[0]}' rate='${x.split(' ')[1]}'/>`).join('')}</Cube></Cube></gesmes:Envelope>`;
  const fx = parseEcb(xml);
  assert.equal(fx.date, '2026-12-09');
  assert.ok(Math.abs(toEur(11.6, 'USD', fx) - 10) < 1e-9);
  assert.equal(toEur(null, 'USD', fx), null);
  assert.throws(() => parseEcb('<html>not rates</html>'));
});
