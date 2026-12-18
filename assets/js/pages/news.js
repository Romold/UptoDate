/* News — every funding round grouped by month, with the filter sheet. */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var params = UD.qs();
  var rounds = UD.allRounds;

  var latestYear = UD.updated.slice(0, 4);
  var thisYear = rounds.filter(function (x) { return x.round.date.slice(0, 4) === latestYear; });
  $('stats').innerHTML = [
    [UD.money(UD.totals.raised), 'raised across the gallery'],
    [UD.totals.rounds, 'rounds tracked'],
    [thisYear.length, 'rounds in ' + latestYear],
    [UD.totals.investors, 'investors involved']
  ].map(function (s) { return '<div class="stat"><b>' + s[0] + '</b><span>' + esc(s[1]) + '</span></div>'; }).join('');

  var state = {
    stage: params.get('stage') || '',
    industry: params.get('industry') || '',
    city: params.get('city') || '',
    q: params.get('q') || ''
  };

  function test(x, st) {
    var names = x.round.investors.map(function (v) { var i = UD.investorBySlug[v]; return i ? i.name : v; }).join(' ');
    return (!st.stage || x.round.stage === st.stage) &&
      (!st.industry || x.startup.industry === st.industry) &&
      (!st.city || x.startup.citySlug === st.city) &&
      UD.textMatch((x.startup.name + ' ' + x.startup.tagline + ' ' + x.startup.city + ' ' + names).toLowerCase(), st.q);
  }

  var sheet = UD.filterSheet({
    id: 'filters',
    title: 'Filter rounds',
    noun: ['round', 'rounds'],
    search: 'Search by company or investor',
    items: rounds,
    state: state,
    test: test,
    groups: [
      { key: 'stage', label: 'Stage', options: UD.stages.map(function (s) { return { value: s, label: s }; }) },
      { key: 'industry', label: 'Industry', options: UD.industries.map(function (i) { return { value: i.slug, label: i.short }; }) },
      { key: 'city', label: 'Location', options: UD.cities.map(function (c) { return { value: c.slug, label: c.name }; }) }
    ],
    onChange: render
  });

  function invLink(slug) {
    var inv = UD.investorBySlug[slug];
    return inv ? '<a href="' + UD.investorUrl(inv) + '">' + esc(inv.name) + '</a>' : esc(slug);
  }

  function story(x) {
    var s = x.startup, r = x.round;
    var rest = r.investors.filter(function (v) { return r.leads.indexOf(v) < 0; });
    var text = '<a href="' + UD.startupUrl(s) + '">' + esc(s.name) + '</a> raised ' + UD.roundPhrase(r);
    if (r.leads.length) {
      text += ' led by ' + UD.list(r.leads.map(invLink));
      if (rest.length) text += ', with ' + UD.list(rest.map(invLink)) + ' joining';
    } else if (rest.length) {
      text += ' from ' + UD.list(rest.map(invLink));
    }
    text += '. ' + esc(s.tagline) + '.';
    return '<article class="list-item news-item">' + UD.logo(s) +
      '<div><p class="news-text">' + text + '</p>' +
      '<div class="news-foot"><span>' + UD.date(r.date) + '</span><span aria-hidden="true">·</span><span>' + esc(s.industryObj.short) + '</span><span aria-hidden="true">·</span><span>' + esc(s.city) + '</span>' +
      (r.sources.length ? '<span aria-hidden="true">·</span><span>via ' + UD.sourceLinks(r.sources) + '</span>' : '') +
      UD.featuredBadge(s) + '</div></div></article>';
  }

  function render() {
    var list = rounds.filter(function (x) { return test(x, state); });
    if (!list.length) {
      $('feed').innerHTML = UD.empty('No rounds match', 'Try a different stage or location, or clear the filters to see the whole feed.', '<button class="btn" type="button" data-clear-all>Clear filters</button>');
    } else {
      var groups = [], byKey = {};
      list.forEach(function (x) {
        var k = x.round.date.slice(0, 7);
        if (!byKey[k]) { byKey[k] = { key: k, items: [], total: 0 }; groups.push(byKey[k]); }
        byKey[k].items.push(x);
        byKey[k].total += x.round.base;
      });
      $('feed').innerHTML = groups.map(function (g) {
        return '<section class="month" aria-labelledby="m-' + g.key + '"><div class="month-head"><h2 id="m-' + g.key + '">' + UD.month(g.key + '-01') + '</h2>' +
          '<span>' + UD.plural(g.items.length, 'round') + ' · ' + UD.money(g.total) + '</span></div>' +
          '<div class="list">' + g.items.map(story).join('') + '</div></section>';
      }).join('');
    }
    UD.resultLine($('result-line'), list.length, rounds.length, ['round', 'rounds'], sheet);
    UD.setQS(state);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-all]')) sheet.clear();
  });

  render();
})();
