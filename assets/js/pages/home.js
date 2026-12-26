/* Explore — hero, funding ticker, startup gallery and the filter sheet.
 *
 * The cards come from data/eu-startups.txt, which the Rust backend writes each
 * time `npm start` runs (see README, "EU-Startups backend"). The page reads the
 * file through the local server and checks it again every few seconds for a
 * while, so it updates itself when the backend finishes. Opened straight from
 * disk (file://), browsers don't let a page read that file, so the demo
 * gallery is shown instead.
 *
 * Everything that adds to the page outside <main> (the filter sheet, listeners)
 * is set up right away, so Bloom can undo it when you move to another page;
 * the data only fills it in. What was read last is kept in memory, so coming
 * back to Explore draws it at once (and Bloom can restore the scroll position)
 * before the file is checked again. */
(function () {
  'use strict';
  var UD = window.UD;
  var $ = function (id) { return document.getElementById(id); };
  var params = UD.qs();
  var main = $('main');
  var SHEET = 'data/eu-startups.txt';
  var WATCH_EVERY = 5000;            // ms between checks of the file
  var WATCH_FOR = 5 * 60 * 1000;     // keep checking for 5 minutes after the page opens
  var onPage = function () { return document.body.contains(main); }; // false once Bloom has moved on

  var items = [];
  var groups = [
    { key: 'industry', label: 'Industry', options: [] },
    { key: 'stage', label: 'Latest round', options: [] },
    { key: 'city', label: 'Location', options: [] }
  ];
  var state = { industry: params.get('industry') || '', stage: params.get('stage') || '', city: params.get('city') || '', q: params.get('q') || '' };
  var mode = null; // DEMO or CARDS below, once the data is known

  var sheet = UD.filterSheet({
    id: 'filters',
    title: 'Filter startups',
    noun: ['startup', 'startups'],
    search: 'Search by name, idea, founder or investor',
    items: items,
    state: state,
    test: function (it, st) { return mode ? mode.test(it, st) : true; },
    groups: groups,
    onChange: render
  });

  function render() {
    if (!mode) return;
    var list = items.filter(function (it) { return mode.test(it, state); });
    $('cards').innerHTML = list.length ? list.map(mode.card).join('') :
      UD.empty('No startups match', 'Try removing a filter or searching for something broader.', '<button class="btn" type="button" data-clear-all>Clear filters</button>');
    UD.resultLine($('result-line'), list.length, items.length, ['startup', 'startups'], sheet);
    UD.setQS(state);
  }

  function fill(list, opts, hero, tickerItems, pill, searchHint) {
    items.length = 0;
    Array.prototype.push.apply(items, list);
    groups.forEach(function (g, i) { g.label = opts[i].label; g.options = opts[i].options; });
    $('hero-sub').textContent = hero;
    var q = $('filters-q');
    if (q) q.placeholder = searchHint;
    var ticker = main.querySelector('.ticker') || $('ticker');
    ticker.outerHTML = UD.ticker(tickerItems, pill);
    UD.paceTicker(main.querySelector('.ticker'), 20); // about 20px per second
    sheet.render();
    render();
  }

  /* ---------------------------------------------------------------- demo */
  var DEMO = {
    test: function (s, st) {
      return (!st.industry || s.industry === st.industry) &&
        (!st.stage || s.stage === st.stage) &&
        (!st.city || s.citySlug === st.city) &&
        UD.textMatch(s.haystack, st.q);
    },
    card: UD.card
  };
  function showDemo() {
    mode = DEMO;
    document.body.removeAttribute('data-cards');
    fill(UD.startups.slice().sort(UD.byRecent), [
      { label: 'Industry', options: UD.industries.map(function (i) { return { value: i.slug, label: i.short }; }) },
      { label: 'Latest round', options: UD.stages.map(function (s) { return { value: s, label: s }; }) },
      { label: 'Location', options: UD.cities.map(function (c) { return { value: c.slug, label: c.name }; }) }
    ], 'A calm, hand-picked gallery of ' + UD.totals.startups + ' promising young companies, the rounds that got them here and the roles they are hiring for.',
    UD.allRounds.slice(0, 45), null, 'Search by name, idea, founder or investor'); // the 45 most recent rounds, 15 per row
  }

  /* ------------------------------------------------- EU-Startups cards */
  var STAGE_ORDER = ['Pre-seed', 'Seed', 'Series A', 'Series B', 'Series C', 'Series D', 'Series E', 'Series F', 'Series G', 'Series H', 'Growth', 'Debt', 'Grant', 'Funding round'];
  var CARDS = {
    test: function (c, st) {
      return (!st.industry || c.industry === st.industry) &&
        (!st.stage || c.stage === st.stage) &&
        (!st.city || c.countrySlug === st.city) &&
        UD.textMatch(c.haystack, st.q);
    },
    card: UD.newsCard
  };
  function showCards(data) {
    mode = CARDS;
    document.body.setAttribute('data-cards', 'eu-startups'); // switches the footer note (see styles.css)
    var cards = data.cards;
    var has = function (key, v) { return cards.some(function (c) { return c[key] === v; }); };
    var stages = STAGE_ORDER.filter(function (s) { return has('stage', s); });
    cards.forEach(function (c) { if (stages.indexOf(c.stage) < 0) stages.push(c.stage); });
    var countries = {};
    cards.forEach(function (c) { if (c.country) countries[c.countrySlug] = c.country; });
    var when = /^\d{4}-\d{2}-\d{2}/.test(data.updated || '') ? ' Updated ' + UD.date(data.updated.slice(0, 10)) + '.' : '';
    fill(cards, [
      { label: 'Industry', options: UD.industries.filter(function (i) { return has('industry', i.slug); }).map(function (i) { return { value: i.slug, label: i.short }; }) },
      { label: 'Round', options: stages.map(function (s) { return { value: s, label: s }; }) },
      { label: 'Country', options: Object.keys(countries).sort().map(function (k) { return { value: k, label: countries[k] }; }) }
    ], UD.plural(cards.length, 'startup', 'startups') + ' from across Europe and the rounds they just raised, from EU-Startups’ funding news.' + when,
    cards.slice(0, 45), UD.newsPill, 'Search by name, headline or place');
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-all]')) sheet.clear();
  });
  // A card picture that can't be loaded (offline, moved) falls back to a painted cover.
  document.addEventListener('error', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.hasAttribute('data-cover-for') || img.src.indexOf('data:') === 0) return;
    var c = items.filter(function (x) { return x.slug === img.getAttribute('data-cover-for'); })[0];
    if (!c) return;
    img.parentNode.classList.remove('card-img-logo', 'is-dark');
    img.alt = '';
    img.src = UD.cover(Object.assign({}, c, { image: '' }));
  }, true);

  /* ------------------------------------------------------------- start */
  if (!/^https?:$/.test(location.protocol)) { showDemo(); return; }

  var memo = UD.cardsMemo = UD.cardsMemo || { text: null, demo: false }; // demo: the file was missing or had no cards
  var started = Date.now();
  var lastText = null;
  // Show the demo if the file doesn't answer quickly; the cards take over whenever they arrive.
  var fallback = setTimeout(function () { if (!mode && onPage()) showDemo(); }, 2500);

  function readSheet() {
    return fetch(SHEET + '?t=' + Date.now(), { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    });
  }
  function apply(text) {
    if (!onPage() || text === lastText) return;
    var data = UD.parseCards(text);
    if (!data.cards.length) { memo.demo = !memo.text; return; }
    lastText = memo.text = text;
    memo.demo = false;
    clearTimeout(fallback);
    showCards(data);
  }

  // Back on Explore during this visit: draw what was read last, right away.
  if (memo.text) apply(memo.text);
  else if (memo.demo) { clearTimeout(fallback); showDemo(); }

  readSheet().then(apply, function () { memo.demo = !memo.text; }).then(function () {
    if (!mode && onPage()) { clearTimeout(fallback); showDemo(); }
  });

  // Watch the file for a while, so the page refreshes itself when the backend writes it.
  (function watch() {
    setTimeout(function () {
      if (!onPage() || Date.now() - started > WATCH_FOR) return;
      readSheet().then(apply, function () {}).then(watch);
    }, WATCH_EVERY);
  })();
})();
