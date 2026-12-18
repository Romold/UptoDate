/* Startup profile: startup.html?s=<slug> */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var root = document.getElementById('profile');
  var s = UD.startupBySlug[UD.qs().get('s') || ''];

  if (!s) {
    UD.setTitle('Startup not found');
    root.innerHTML = '<div class="hero" style="padding-bottom:0">' + UD.empty('We couldn’t find that startup',
      'The link may be out of date, or the company has not been added to the gallery yet.',
      '<a class="btn" href="index.html">Back to all startups</a>') + '</div>';
    return;
  }

  UD.setTitle(s.name);
  var ind = s.industryObj;
  var placeholder = /\.example$/i.test(s.domain || '');
  var site = s.website || (s.domain ? 'https://' + s.domain : '');
  var website = placeholder
    ? '<a class="btn" aria-disabled="true" role="link" title="Fictional company, so this is a placeholder address">' + UD.icon('globe', 'icon-sm') + esc(s.domain) + '</a>'
    : site ? '<a class="btn" href="' + esc(site) + '" target="_blank" rel="noopener">' + UD.icon('external', 'icon-sm') + 'Visit ' + esc(s.domain || site.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]) + '</a>' : '';

  var facts = [
    ['Founded', s.founded || ''],
    ['Team', s.team ? UD.plural(s.team, 'person', 'people') : ''],
    ['Total raised', s.raisedLabel],
    ['Latest round', s.latest ? s.stage + ', ' + UD.shortDate(s.lastDate) : s.launched ? 'None yet (launched ' + UD.shortDate(s.launched) + ')' : ''],
    ['Based in', s.city + (s.country && s.country !== s.city ? ', ' + s.country : '')],
    ['Industry', ind ? ind.name : '']
  ].filter(function (f) { return f[1] !== ''; });

  var timeline = s.rounds.slice().reverse().map(function (r) {
    var rest = r.investors.filter(function (v) { return r.leads.indexOf(v) < 0; });
    var who = r.leads.length ? 'Led by ' + UD.investorLinks(r.leads) + (rest.length ? ', with ' + UD.investorLinks(rest) : '')
      : rest.length ? 'With ' + UD.investorLinks(rest) : 'Investors not named';
    return '<li><div class="tl-head"><span class="tl-amount">' + esc(UD.roundLabel(r)) + '</span><span class="tl-date">' + UD.date(r.date) + '</span></div>' +
      '<div class="tl-inv">' + who + '</div>' +
      (r.sources.length ? '<div class="tl-inv tl-src">Reported by ' + UD.sourceLinks(r.sources) + '</div>' : '') + '</li>';
  }).join('');
  if (!timeline) {
    timeline = '<li><div class="tl-head"><span class="tl-amount">No funding round reported yet</span>' +
      (s.launched ? '<span class="tl-date">Launched ' + UD.date(s.launched) + '</span>' : '') + '</div>' +
      (s.sources.length ? '<div class="tl-inv tl-src">Reported by ' + UD.sourceLinks(s.sources) + '</div>' : '') + '</li>';
  }

  var people = s.founders.length ? s.founders.map(function (f) {
    return '<div class="person">' + UD.avatar({ name: f.name, color: s.color }) + '<div><b>' + esc(f.name) + '</b><span>' + esc(f.role) + '</span></div></div>';
  }).join('') : '<p class="secondary">The reports we found don’t name the founders.</p>';

  var WP = { 'On-site': 'Onsite', Hybrid: 'Hybrid', Remote: 'Remote' };
  var jobs = s.jobs.length ? '<div class="rows">' + s.jobs.map(function (j) {
    return '<div class="row"><div><div class="row-title">' + esc(j.title) + '</div><div class="row-sub">' + esc(j.dept) + ' · ' + esc(j.location) + '</div></div>' +
      '<div class="row-end"><span class="tag">' + esc(WP[j.workplace] || j.workplace) + '</span></div></div>';
  }).join('') + '</div><p class="muted" style="margin-top:16px;font-size:14px">Demo listings: there is nowhere to apply for these fictional roles.</p>'
    : '<p class="secondary">' + (UD.live ? 'Open roles aren’t tracked yet.' : 'No open roles listed right now.') + '</p>';

  var investors = s.investorSlugs.length ? '<div class="rows">' + s.investorSlugs.map(function (v) {
    var inv = UD.investorBySlug[v];
    if (!inv) return '';
    var led = s.rounds.filter(function (r) { return r.leads.indexOf(v) > -1; }).map(function (r) { return r.stage; });
    var sub = [inv.type, inv.city || inv.country || ''].filter(Boolean).join(' · ');
    return '<a class="row" href="' + UD.investorUrl(inv) + '">' + UD.avatar(inv) + '<div><div class="row-title">' + esc(inv.name) + '</div>' +
      '<div class="row-sub">' + esc(sub) + (led.length ? ' · led the ' + esc(UD.list(led)) + ' round' + (led.length > 1 ? 's' : '') : '') + '</div></div></a>';
  }).join('') + '</div>' : '<p class="secondary">No investors named yet.</p>';

  var similar = UD.startups.filter(function (x) { return x !== s && x.industry === s.industry; }).sort(UD.byRecent);
  if (similar.length < 3) {
    similar = similar.concat(UD.startups.filter(function (x) { return x !== s && similar.indexOf(x) < 0 && x.stage === s.stage; }).sort(UD.byRecent));
  }
  similar = similar.slice(0, 3);

  root.innerHTML =
    '<article class="profile">' +
      '<a class="back" href="index.html">' + UD.icon('back', 'icon-sm') + 'All startups</a>' +
      '<div class="profile-cover"><img src="' + UD.cover(s) + '" alt="" width="760" height="400"></div>' +
      '<div class="profile-id">' + UD.logo(s, 'logo-lg') +
        '<h1>' + esc(s.name) + '</h1>' +
        (s.featured ? UD.featuredBadge(s) : '') +
        '<p class="sub">' + esc(s.tagline) + '</p>' +
        '<p class="profile-meta">' + esc(UD.metaLine(s)) + '</p>' +
        '<div class="actions">' + website +
          '<button class="btn" type="button" data-copy="" data-copied="Link copied">' + UD.icon('link', 'icon-sm') + 'Copy link</button></div>' +
      '</div>' +
    '</article>' +
    '<div class="panel-grid narrow" style="margin-top:64px;text-align:left">' +
      '<section class="panel span-2" aria-labelledby="h-about"><h2 id="h-about">About ' + esc(s.name) + '</h2>' +
        '<p class="secondary" style="font-size:17px">' + esc(s.about || s.tagline + '.') + '</p>' +
        (UD.live ? '<p class="muted" style="margin-top:12px;font-size:14px">Written with AI from the news reports credited under Funding history.</p>' : '') +
        (s.tags && s.tags.length ? '<div class="li-tags" style="justify-content:flex-start;margin-top:18px">' + s.tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</section>' +
      '<section class="panel" aria-labelledby="h-facts"><h2 id="h-facts">At a glance</h2><dl class="facts">' +
        facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl></section>' +
      '<section class="panel" aria-labelledby="h-rounds"><h2 id="h-rounds">Funding history</h2><ol class="timeline">' + timeline + '</ol></section>' +
      '<section class="panel" aria-labelledby="h-team"><h2 id="h-team">Founders</h2><div class="people">' + people + '</div></section>' +
      '<section class="panel" aria-labelledby="h-inv"><h2 id="h-inv">Investors</h2>' + investors + '</section>' +
      '<section class="panel span-2" id="jobs" aria-labelledby="h-jobs"><h2 id="h-jobs">Open roles' + (s.jobs.length ? ' <span class="muted" style="font-weight:700">' + s.jobs.length + '</span>' : '') + '</h2>' + jobs + '</section>' +
    '</div>' +
    (similar.length ? '<section class="section" aria-labelledby="h-similar"><div class="section-head"><h2 id="h-similar">More like ' + esc(s.name) + '</h2>' +
      '<p>Other recently funded companies in ' + esc(ind ? ind.name : 'the gallery') + '.</p></div><div class="cards">' + similar.map(UD.card).join('') + '</div></section>' : '');

  if (window.location.hash === '#jobs') {
    var j = document.getElementById('jobs');
    if (j) j.scrollIntoView();
  }
})();
