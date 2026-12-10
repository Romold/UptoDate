/* Funding feed: every round, newest first, grouped by month */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- headline stats (relative to the dataset's last update) ---------- */
  var last30 = UD.allRounds.filter(function (x) { return UD.daysBetween(x.round.date, UD.updated) < 30; });
  var last90 = UD.allRounds.filter(function (x) { return UD.daysBetween(x.round.date, UD.updated) < 90; });
  var biggest = last90.slice().sort(function (a, b) { return b.round.amount - a.round.amount; })[0];
  var invCount = {};
  last90.forEach(function (x) { x.round.investors.forEach(function (v) { invCount[v] = (invCount[v] || 0) + 1; }); });
  var topInv = UD.investorBySlug[Object.keys(invCount).sort(function (a, b) { return invCount[b] - invCount[a]; })[0]];

  $('news-stats').innerHTML = [
    [last30.length, 'rounds in the last 30 days'],
    [UD.money(last30.reduce(function (n, x) { return n + x.round.amount; }, 0)), 'raised in the last 30 days'],
    [biggest ? UD.money(biggest.round.amount) : '—', biggest ? 'largest recent round (' + esc(biggest.startup.name) + ')' : 'largest recent round'],
    [topInv ? esc(topInv.name) : '—', topInv ? 'most active investor, ' + invCount[topInv.slug] + ' deals in 90 days' : 'most active investor']
  ].map(function (s) { return '<div class="stat"><b>' + s[0] + '</b><span>' + s[1] + '</span></div>'; }).join('');

  /* ---------- filters ---------- */
  var qs = UD.qs();
  var state = { q: qs.get('q') || '', stage: qs.get('stage') || '', industry: qs.get('industry') || '' };
  if (UD.stages.indexOf(state.stage) < 0) state.stage = '';
  if (!UD.industryBySlug[state.industry]) state.industry = '';

  function matches(x) {
    if (state.stage && x.round.stage !== state.stage) return false;
    if (state.industry && x.startup.industry !== state.industry) return false;
    if (!state.q) return true;
    var hay = (x.startup.name + ' ' + x.startup.tagline + ' ' + x.startup.city + ' ' + x.round.investors.map(function (v) {
      return UD.investorBySlug[v] ? UD.investorBySlug[v].name : v;
    }).join(' ')).toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function item(x) {
    var s = x.startup, r = x.round;
    var lead = UD.investorBySlug[r.lead];
    var others = r.investors.slice(1);
    var article = /^[AEIOU]/i.test(r.stage) ? 'an' : 'a';
    return '<article class="feed-item"><time class="feed-date" datetime="' + r.date + '">' + UD.dayMonth(r.date) + '</time>' + UD.logo(s) +
      '<div><p class="feed-text"><a href="' + UD.startupUrl(s) + '">' + esc(s.name) + '</a> raised ' + article + ' <span class="amt">' + UD.money(r.amount) + ' ' + esc(r.stage) + '</span> round' +
      (lead ? ' led by <a href="' + UD.investorUrl(lead) + '">' + esc(lead.name) + '</a>' : '') +
      (others.length ? ', with ' + UD.investorLinks(others) + ' joining' : '') + '. ' +
      '<span class="muted">' + esc(s.tagline) + '.</span></p>' +
      '<div class="feed-sub"><a class="meta" href="index.html?industry=' + s.industry + '">' + esc(s.industryObj.short) + '</a>' +
      '<a class="meta" href="index.html?city=' + s.citySlug + '">' + UD.icon('pin') + esc(s.city) + '</a>' +
      '<span class="meta">' + UD.money(s.raised) + ' raised to date</span></div></div></article>';
  }

  function render() {
    $('f-stage').innerHTML = '<option value="">All stages</option>' + UD.stages.map(function (st) {
      return '<option' + (st === state.stage ? ' selected' : '') + '>' + st + '</option>';
    }).join('');
    $('f-stage').classList.toggle('is-set', !!state.stage);
    $('f-industry').innerHTML = '<option value="">All industries</option>' + UD.industries.map(function (i) {
      return '<option value="' + i.slug + '"' + (i.slug === state.industry ? ' selected' : '') + '>' + esc(i.name) + '</option>';
    }).join('');
    $('f-industry').classList.toggle('is-set', !!state.industry);

    var list = UD.allRounds.filter(matches);
    var months = [];
    var byMonth = {};
    list.forEach(function (x) {
      var k = x.round.date.slice(0, 7);
      if (!byMonth[k]) { byMonth[k] = []; months.push(k); }
      byMonth[k].push(x);
    });

    $('result-line').innerHTML = '<span><b>' + UD.plural(list.length, 'round') + '</b> totalling ' + UD.money(list.reduce(function (n, x) { return n + x.round.amount; }, 0)) + '</span>' +
      (state.q || state.stage || state.industry ? '<button class="text-btn" type="button" id="reset">Clear filters</button>' : '');

    $('feed').innerHTML = list.length ? months.map(function (k) {
      var items = byMonth[k];
      var total = items.reduce(function (n, x) { return n + x.round.amount; }, 0);
      return '<section class="feed-month" aria-label="' + UD.month(k + '-01') + '"><div class="feed-month-head"><h2>' + UD.month(k + '-01') + '</h2>' +
        '<span>' + UD.plural(items.length, 'round') + ' · ' + UD.money(total) + '</span></div>' + items.map(item).join('') + '</section>';
    }).join('') : UD.empty('No rounds match', 'Try a different stage or industry.', '<button class="btn" type="button" id="reset">Clear filters</button>');

    UD.setQS({ q: state.q, stage: state.stage, industry: state.industry });
  }

  var q = $('q');
  q.value = state.q;
  q.addEventListener('input', UD.debounce(function () { state.q = q.value.trim(); render(); }, 150));
  $('f-stage').addEventListener('change', function (e) { state.stage = e.target.value; render(); });
  $('f-industry').addEventListener('change', function (e) { state.industry = e.target.value; render(); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#reset')) { state.q = state.stage = state.industry = ''; q.value = ''; render(); }
  });
  render();
})();
