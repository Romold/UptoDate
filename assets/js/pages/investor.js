/* Investor profile page: investor.html?i=<slug> */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var root = document.getElementById('investor');
  var inv = UD.investorBySlug[UD.qs().get('i') || ''];

  if (!inv) {
    UD.setTitle('Investor not found');
    root.innerHTML = '<div style="padding:80px 0">' + UD.empty('We couldn’t find that investor',
      'The link may be mistyped, or the investor may have been removed.',
      '<a class="btn" href="investors.html">' + UD.icon('back', 'icon-sm') + 'All investors</a>') + '</div>';
    return;
  }
  UD.setTitle(inv.name);

  var capital = inv.rounds.reduce(function (n, x) { return n + x.round.amount; }, 0);
  var byInd = {};
  inv.portfolio.forEach(function (s) { byInd[s.industry] = (byInd[s.industry] || 0) + 1; });
  var topInd = Object.keys(byInd).sort(function (a, b) { return byInd[b] - byInd[a]; })[0];

  var head = '<nav class="crumbs" aria-label="Breadcrumb" style="margin-top:28px"><a href="investors.html">Investors</a><span>/</span><span aria-current="page">' + esc(inv.name) + '</span></nav>' +
    '<header class="detail-head" style="padding-top:8px">' + UD.avatar(inv, 'sq xl') +
    '<div><h1>' + esc(inv.name) + '</h1><p class="tagline">' + esc(inv.blurb) + '</p>' +
    '<div class="card-meta"><span class="meta strong">' + esc(inv.type) + '</span><span class="meta">' + UD.icon('pin') + esc(inv.city) + '</span>' +
    '<span class="meta">' + UD.icon('calendar') + 'Since ' + inv.founded + '</span></div></div>' +
    '<div class="detail-actions"><a class="btn btn-primary" href="index.html?investor=' + inv.slug + '">' + UD.icon('layers', 'icon-sm') + 'Filter the gallery</a>' +
    '<button class="btn" type="button" data-copy>' + UD.icon('link', 'icon-sm') + 'Copy link</button></div></header>';

  var stats = '<div class="stat-row">' + [
    [inv.portfolio.length, 'portfolio companies here'],
    [inv.rounds.length, 'rounds joined'],
    [inv.led, 'rounds led'],
    [UD.money(capital), 'combined size of those rounds'],
    [topInd ? UD.industryBySlug[topInd].short : '—', 'most active industry']
  ].map(function (s) { return '<div class="stat"><b>' + esc(s[0]) + '</b><span>' + s[1] + '</span></div>'; }).join('') + '</div>';

  var focus = '<div class="card-meta" style="margin-top:20px"><span class="muted" style="font-size:14px;margin-right:4px;align-self:center">Focus:</span>' +
    inv.focus.map(function (f) {
      var i = UD.industryBySlug[f];
      return i ? '<a class="meta" href="index.html?industry=' + i.slug + '&amp;investor=' + inv.slug + '">' + esc(i.name) + '</a>' : '';
    }).join('') + '</div>';

  var portfolio = '<section class="section" aria-labelledby="h-port"><div class="section-head"><div><h2 id="h-port">Portfolio in the gallery</h2>' +
    '<p>Companies where ' + esc(inv.name) + ' joined at least one round, most recently funded first.</p></div></div>' +
    '<div class="grid">' + inv.portfolio.map(UD.card).join('') + '</div></section>';

  var activity = '<section class="section" aria-labelledby="h-act"><div class="section-head"><div><h2 id="h-act">Deal activity</h2>' +
    '<p>Every round in the dataset that ' + esc(inv.name) + ' took part in.</p></div></div><div class="panel"><div class="list-rows">' +
    inv.rounds.map(function (x) {
      return '<a class="row-link" href="' + UD.startupUrl(x.startup) + '">' + UD.logo(x.startup) +
        '<div><div class="row-title">' + esc(x.startup.name) + '</div><div class="row-sub">' + esc(x.round.stage) + ' · ' + UD.money(x.round.amount) + ' · ' + UD.date(x.round.date) + '</div></div>' +
        '<div class="row-end">' + (x.led ? '<span class="meta strong">Lead</span>' : '<span class="meta">Participant</span>') + '</div></a>';
    }).join('') + '</div></div></section>';

  root.innerHTML = head + stats + focus + portfolio + activity;
})();
