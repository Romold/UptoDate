/* Investor profile: investor.html?i=<slug> */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var root = document.getElementById('profile');
  var inv = UD.investorBySlug[UD.qs().get('i') || ''];

  if (!inv) {
    UD.setTitle('Investor not found');
    root.innerHTML = '<div class="hero" style="padding-bottom:0">' + UD.empty('We couldn’t find that investor',
      'The link may be out of date. The full list is on the investors page.',
      '<a class="btn" href="investors.html">All investors</a>') + '</div>';
    return;
  }

  UD.setTitle(inv.name);
  var focus = inv.focus.map(function (f) { return UD.industryBySlug[f]; }).filter(Boolean);
  var total = inv.rounds.reduce(function (n, x) { return n + x.round.base; }, 0);
  var where = inv.city ? inv.city + (inv.country && inv.country !== inv.city ? ', ' + inv.country : '') : inv.country || '';
  var meta = [inv.type, where ? 'Based in ' + where : '', inv.founded ? 'Investing since ' + inv.founded : ''].filter(Boolean).join(' · ');

  var deals = inv.rounds.map(function (x) {
    var s = x.startup, r = x.round;
    return '<a class="row" href="' + UD.startupUrl(s) + '">' + UD.logo(s) +
      '<div><div class="row-title">' + esc(s.name) + '</div><div class="row-sub">' + esc(UD.roundLabel(r)) + ' · ' + UD.date(r.date) + '</div></div>' +
      '<div class="row-end"><span class="tag">' + (x.led ? 'Led' : 'Joined') + '</span></div></a>';
  }).join('');

  root.innerHTML =
    '<article class="profile">' +
      '<a class="back" href="investors.html">' + UD.icon('back', 'icon-sm') + 'All investors</a>' +
      '<div class="profile-id">' + UD.avatar(inv, 'avatar-lg') +
        '<h1>' + esc(inv.name) + '</h1>' +
        '<p class="sub">' + esc(UD.investorBlurb(inv)) + '</p>' +
        '<p class="profile-meta">' + esc(meta) + '</p>' +
        (focus.length ? '<div class="actions">' + focus.map(function (f) {
          return '<a class="tag" href="index.html?industry=' + encodeURIComponent(f.slug) + '">' + esc(f.name) + '</a>';
        }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="stat-row narrow">' +
        [[inv.portfolio.length, inv.portfolio.length === 1 ? 'company in the gallery' : 'companies in the gallery'], [inv.rounds.length, inv.rounds.length === 1 ? 'round joined' : 'rounds joined'],
          [inv.led, inv.led === 1 ? 'round led' : 'rounds led'], [(UD.live ? '≈ ' : '') + UD.money(total), inv.rounds.length === 1 ? 'raised in that round' : 'raised in those rounds']]
          .map(function (x) { return '<div class="stat"><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') +
      '</div>' +
    '</article>' +
    (inv.portfolio.length ? '<section class="section" aria-labelledby="h-portfolio"><div class="section-head"><h2 id="h-portfolio">Portfolio</h2>' +
      '<p>Companies in the gallery that ' + esc(inv.name) + ' has backed, most recently funded first.</p></div>' +
      '<div class="cards">' + inv.portfolio.map(UD.card).join('') + '</div></section>' : '') +
    '<section class="section narrow" aria-labelledby="h-deals"><div class="section-head"><h2 id="h-deals">Deal history</h2><p>Every round ' + esc(inv.name) + ' took part in, newest first.</p></div>' +
      '<div class="panel">' + (deals ? '<div class="rows">' + deals + '</div>' : '<p class="secondary">No rounds recorded yet.</p>') + '</div></section>';
})();
