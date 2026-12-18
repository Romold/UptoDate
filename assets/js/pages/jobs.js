/* Jobs — every open role, newest funding first, with the filter sheet. */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var params = UD.qs();

  var jobs = UD.allJobs.slice().sort(function (a, b) {
    return UD.byRecent(a.startup, b.startup) || a.title.localeCompare(b.title);
  });
  var companies = {};
  jobs.forEach(function (j) { companies[j.startup.slug] = 1; });
  $('hero-sub').textContent = !jobs.length && UD.live
    ? 'Fresh funding usually means fresh hiring. Open roles at the companies in the gallery aren’t tracked yet.'
    : 'Fresh funding usually means fresh hiring. ' + UD.plural(jobs.length, 'open role') + ' at ' +
      Object.keys(companies).length + ' companies in the gallery, newest rounds first.';

  function distinct(fn) {
    var seen = {}, out = [];
    jobs.forEach(function (j) { var v = fn(j); if (v && !seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }
  var WORKPLACES = ['On-site', 'Hybrid', 'Remote'];
  var WORKPLACE_LABEL = { 'On-site': 'Onsite', Hybrid: 'Hybrid', Remote: 'Remote' };

  var state = {
    dept: params.get('dept') || '',
    workplace: params.get('workplace') || '',
    industry: params.get('industry') || '',
    city: params.get('city') || '',
    q: params.get('q') || ''
  };

  function test(j, st) {
    return (!st.dept || j.dept === st.dept) &&
      (!st.workplace || j.workplace === st.workplace) &&
      (!st.industry || j.startup.industry === st.industry) &&
      (!st.city || j.startup.citySlug === st.city) &&
      UD.textMatch((j.title + ' ' + j.dept + ' ' + j.location + ' ' + j.startup.haystack).toLowerCase(), st.q);
  }

  var sheet = UD.filterSheet({
    id: 'filters',
    title: 'Filter roles',
    noun: ['role', 'roles'],
    search: 'Search by title, company or skill',
    items: jobs,
    state: state,
    test: test,
    groups: [
      { key: 'dept', label: 'Team', options: distinct(function (j) { return j.dept; }).sort().map(function (d) { return { value: d, label: d }; }) },
      { key: 'workplace', label: 'Workplace', options: WORKPLACES.map(function (w) { return { value: w, label: WORKPLACE_LABEL[w] }; }) },
      { key: 'industry', label: 'Industry', options: UD.industries.map(function (i) { return { value: i.slug, label: i.short }; }) },
      { key: 'city', label: 'Company location', options: UD.cities.map(function (c) { return { value: c.slug, label: c.name }; }) }
    ],
    onChange: render
  });

  function item(j) {
    var s = j.startup;
    return '<a class="list-item" href="' + UD.startupUrl(s) + '#jobs">' + UD.logo(s) +
      '<div><div class="li-title">' + esc(j.title) + '</div>' +
      '<div class="li-sub">' + esc(s.name) + (s.latest ? ' <span class="muted">·</span> ' + esc(UD.roundLabel(s.latest)) + ' <span class="muted">·</span> ' + UD.shortDate(s.latest.date) : '') + '</div></div>' +
      '<div class="li-tags">' + (/^remote/i.test(j.location) ? '' : '<span class="tag">' + esc(WORKPLACE_LABEL[j.workplace] || j.workplace) + '</span>') +
      '<span class="tag">' + esc(j.location) + '</span></div></a>';
  }

  function render() {
    var list = jobs.filter(function (j) { return test(j, state); });
    $('list').innerHTML = list.length ? list.map(item).join('') : !jobs.length
      ? UD.empty('No open roles yet', 'Hiring isn’t tracked yet. Browse the startups instead.', '<a class="btn" href="index.html">See all startups</a>')
      : UD.empty('No roles match', 'Try another team or workplace, or clear the filters to see every role.', '<button class="btn" type="button" data-clear-all>Clear filters</button>');
    UD.resultLine($('result-line'), list.length, jobs.length, ['role', 'roles'], sheet);
    UD.setQS(state);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-all]')) sheet.clear();
  });

  render();
})();
