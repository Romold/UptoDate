/* Startup profile page: startup.html?s=<slug> */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var root = document.getElementById('startup');
  var slug = UD.qs().get('s') || UD.qs().get('slug') || '';
  var s = UD.startupBySlug[slug];

  if (!s) {
    UD.setTitle('Startup not found');
    root.innerHTML = '<div style="padding:80px 0">' + UD.empty('We couldn’t find that startup',
      'The link may be mistyped, or the company may have been removed from the gallery.',
      '<a class="btn" href="index.html">' + UD.icon('back', 'icon-sm') + 'Back to all startups</a>') + '</div>';
    return;
  }

  UD.setTitle(s.name + ' — ' + s.tagline);
  var ind = s.industryObj;
  var isPlaceholder = /\.example$/i.test(s.domain);

  /* ---------- header ---------- */
  var website = isPlaceholder
    ? '<a class="btn btn-primary" aria-disabled="true" title="Fictional company: this is a placeholder domain">' + UD.icon('globe', 'icon-sm') + esc(s.domain) + '</a>'
    : '<a class="btn btn-primary" href="https://' + esc(s.domain) + '" target="_blank" rel="noopener">' + UD.icon('external', 'icon-sm') + 'Visit ' + esc(s.domain) + '</a>';

  var head = '<nav class="crumbs" aria-label="Breadcrumb" style="margin-top:28px"><a href="index.html">Startups</a><span>/</span>' +
    '<a href="index.html?industry=' + ind.slug + '">' + esc(ind.name) + '</a><span>/</span><span aria-current="page">' + esc(s.name) + '</span></nav>' +
    '<header class="detail-head" style="padding-top:8px">' + UD.logo(s) +
    '<div><h1>' + esc(s.name) + '</h1><p class="tagline">' + esc(s.tagline) + '</p>' +
    '<div class="card-meta"><span class="meta strong">' + esc(s.stage) + ' · ' + UD.money(s.latest.amount) + '</span>' +
    '<a class="meta" href="index.html?city=' + s.citySlug + '">' + UD.icon('pin') + esc(s.city) + ', ' + esc(s.country) + '</a>' +
    '<a class="meta" href="index.html?industry=' + ind.slug + '">' + esc(ind.name) + '</a></div></div>' +
    '<div class="detail-actions">' + website + UD.saveBtn(s, true) +
    '<button class="btn" type="button" data-copy aria-label="Copy link to this page">' + UD.icon('link', 'icon-sm') + 'Copy link</button></div></header>';

  var shot = '<div class="detail-shot">' + UD.preview(s, { chrome: true }) + '</div>';

  /* ---------- main column ---------- */
  var about = '<section class="panel" aria-labelledby="h-about"><h2 id="h-about">About</h2><div class="prose"><p>' + esc(s.about) + '</p></div>' +
    '<div class="card-meta" style="margin-top:16px">' + (s.tags || []).map(function (t) {
      return '<a class="meta" href="index.html?q=' + encodeURIComponent(t) + '">#' + esc(t) + '</a>';
    }).join('') + '</div></section>';

  var timeline = '<section class="panel" aria-labelledby="h-funding"><h2 id="h-funding">Funding history</h2><ol class="timeline">' +
    s.rounds.slice().reverse().map(function (r) {
      var lead = UD.investorBySlug[r.lead];
      var others = r.investors.slice(1);
      return '<li><div class="tl-top"><span class="tl-amount">' + UD.money(r.amount) + '</span><span class="tl-stage">' + esc(r.stage) + '</span>' +
        '<time class="tl-date" datetime="' + r.date + '">' + UD.date(r.date) + '</time></div>' +
        '<p class="tl-inv">Led by ' + (lead ? '<a href="' + UD.investorUrl(lead) + '">' + esc(lead.name) + '</a>' : esc(r.lead)) +
        (others.length ? ', with ' + UD.investorLinks(others) : '') + '.</p></li>';
    }).join('') + '</ol></section>';

  var people = '<section class="panel" aria-labelledby="h-team"><h2 id="h-team">Founders</h2><div class="people">' +
    s.founders.map(function (f) {
      return '<div class="person"><span class="avatar" style="--c:' + s.color + '" aria-hidden="true">' + esc(UD.initials(f.name)) + '</span>' +
        '<div><b>' + esc(f.name) + '</b><span>' + esc(f.role) + '</span></div></div>';
    }).join('') + '</div></section>';

  var jobs = '<section class="panel" id="jobs" aria-labelledby="h-jobs"><h2 id="h-jobs">Open roles <span class="faint">(' + s.jobs.length + ')</span></h2>' +
    (s.jobs.length ? '<div class="list-rows">' + s.jobs.map(function (j) {
      return '<div class="row-link"><div><div class="row-title">' + esc(j.title) + '</div><div class="row-sub">' + esc(j.dept) + ' · ' + esc(j.location) + '</div></div>' +
        '<div class="row-end"><span class="meta">' + esc(j.workplace) + '</span></div></div>';
    }).join('') + '</div><p class="faint" style="margin-top:12px;font-size:13.5px">Listings are illustrative; this demo has no application flow.</p>'
      : '<p class="muted">No open roles listed right now.</p>') + '</section>';

  /* ---------- sidebar ---------- */
  var facts = [
    ['Founded', s.founded],
    ['Team size', s.team + ' people'],
    ['Stage', s.stage],
    ['Total raised', UD.money(s.raised)],
    ['Last round', UD.date(s.lastDate)],
    ['Headquarters', s.city]
  ];
  var factsHtml = '<section class="panel" aria-labelledby="h-facts"><h2 id="h-facts">Key facts</h2><dl class="facts">' +
    facts.map(function (f) { return '<div class="fact"><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></section>';

  var invHtml = '<section class="panel" aria-labelledby="h-inv"><h2 id="h-inv">Investors</h2><div class="list-rows">' +
    s.investorSlugs.map(function (v) {
      var inv = UD.investorBySlug[v];
      if (!inv) return '';
      var led = s.rounds.filter(function (r) { return r.lead === v; }).map(function (r) { return r.stage; });
      return '<a class="row-link" href="' + UD.investorUrl(inv) + '">' + UD.avatar(inv) +
        '<div><div class="row-title">' + esc(inv.name) + '</div><div class="row-sub">' + esc(inv.type) + ' · ' + esc(inv.city) + '</div>' +
        (led.length ? '<div class="row-sub" style="color:var(--accent-text);font-weight:600">Led the ' + esc(UD.list(led)) + ' round' + (led.length > 1 ? 's' : '') + '</div>' : '') +
        '</div></a>';
    }).join('') + '</div></section>';

  /* ---------- similar ---------- */
  var similar = ind.startups.filter(function (x) { return x !== s; });
  if (similar.length < 3) {
    similar = similar.concat(UD.startups.filter(function (x) { return x !== s && similar.indexOf(x) < 0 && x.stage === s.stage; }));
  }
  similar = similar.sort(UD.sorters.recent).slice(0, 3);
  var similarHtml = similar.length ? '<section class="section" aria-labelledby="h-sim"><div class="section-head"><div><h2 id="h-sim">More in ' + esc(ind.name) + '</h2>' +
    '<p>Other recently funded companies working on similar problems.</p></div>' +
    '<a class="link-arrow" href="index.html?industry=' + ind.slug + '">See all ' + UD.icon('arrow', 'icon-sm') + '</a></div>' +
    '<div class="grid">' + similar.map(UD.card).join('') + '</div></section>' : '';

  root.innerHTML = head + shot +
    '<div class="detail-grid"><div>' + about + timeline + people + jobs + '</div>' +
    '<aside><div class="sticky">' + factsHtml + invHtml + '</div></aside></div>' + similarHtml;

  if (window.location.hash === '#jobs') {
    var j = document.getElementById('jobs');
    if (j) j.scrollIntoView();
  }
})();
