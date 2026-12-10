/* Jobs board: every open role across the gallery */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var WORKPLACES = ['Remote', 'Hybrid', 'On-site'];
  var depts = [];
  UD.allJobs.forEach(function (j) { if (depts.indexOf(j.dept) < 0) depts.push(j.dept); });
  depts.sort();

  var qs = UD.qs();
  var state = { q: qs.get('q') || '', dept: qs.get('dept') || '', industry: qs.get('industry') || '', workplace: qs.get('workplace') || '' };
  if (depts.indexOf(state.dept) < 0) state.dept = '';
  if (!UD.industryBySlug[state.industry]) state.industry = '';
  if (WORKPLACES.indexOf(state.workplace) < 0) state.workplace = '';

  function matches(j, except) {
    if (except !== 'dept' && state.dept && j.dept !== state.dept) return false;
    if (except !== 'industry' && state.industry && j.startup.industry !== state.industry) return false;
    if (except !== 'workplace' && state.workplace && j.workplace !== state.workplace) return false;
    if (!state.q) return true;
    var hay = (j.title + ' ' + j.dept + ' ' + j.location + ' ' + j.workplace + ' ' + j.startup.name + ' ' + j.startup.tagline + ' ' + j.startup.industryObj.name).toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function options(el, all, items, value) {
    el.innerHTML = '<option value="">' + all + '</option>' + items.map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? ' selected' : '') + '>' + esc(o[1]) + ' (' + o[2] + ')</option>';
    }).join('');
    el.value = value;
    el.classList.toggle('is-set', !!value);
  }

  function render() {
    var forDept = UD.allJobs.filter(function (j) { return matches(j, 'dept'); });
    options($('f-dept'), 'All departments', depts.map(function (d) {
      return [d, d, forDept.filter(function (j) { return j.dept === d; }).length];
    }), state.dept);

    var forInd = UD.allJobs.filter(function (j) { return matches(j, 'industry'); });
    options($('f-industry'), 'All industries', UD.industries.map(function (i) {
      return [i.slug, i.name, forInd.filter(function (j) { return j.startup.industry === i.slug; }).length];
    }), state.industry);

    var forWp = UD.allJobs.filter(function (j) { return matches(j, 'workplace'); });
    $('workplace-chips').innerHTML = [''].concat(WORKPLACES).map(function (w) {
      var n = forWp.filter(function (j) { return !w || j.workplace === w; }).length;
      return '<button class="chip" type="button" data-wp="' + w + '" aria-pressed="' + (state.workplace === w) + '">' + (w || 'Any') + ' <span class="count">' + n + '</span></button>';
    }).join('');

    var list = UD.allJobs.filter(function (j) { return matches(j); }).sort(function (a, b) {
      return UD.sorters.recent(a.startup, b.startup) || a.title.localeCompare(b.title);
    });
    var companies = {};
    list.forEach(function (j) { companies[j.startup.slug] = 1; });
    $('result-line').innerHTML = '<span><b>' + UD.plural(list.length, 'role') + '</b> at ' + UD.plural(Object.keys(companies).length, 'company', 'companies') + '</span>' +
      (state.q || state.dept || state.industry || state.workplace ? '<button class="text-btn" type="button" id="reset">Clear filters</button>' : '');

    $('jobs').innerHTML = list.length ? '<div class="job-list">' + list.map(function (j) {
      var s = j.startup;
      return '<a class="job" href="' + UD.startupUrl(s) + '#jobs">' + UD.logo(s) +
        '<div><div class="job-title">' + esc(j.title) + '</div><div class="job-sub">' + esc(s.name) + ' · ' + esc(s.stage) + ' ' + UD.money(s.latest.amount) + ' · ' + esc(j.location) + '</div></div>' +
        '<div class="job-tags"><span class="meta">' + esc(j.dept) + '</span><span class="meta' + (j.workplace === 'Remote' ? ' strong' : '') + '">' + esc(j.workplace) + '</span></div></a>';
    }).join('') + '</div>'
      : UD.empty('No roles match', 'Try another department or clear the search.', '<button class="btn" type="button" id="reset">Clear filters</button>');

    UD.setQS({ q: state.q, dept: state.dept, industry: state.industry, workplace: state.workplace });
  }

  var q = $('q');
  q.value = state.q;
  q.addEventListener('input', UD.debounce(function () { state.q = q.value.trim(); render(); }, 120));
  $('f-dept').addEventListener('change', function (e) { state.dept = e.target.value; render(); });
  $('f-industry').addEventListener('change', function (e) { state.industry = e.target.value; render(); });
  $('workplace-chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-wp]');
    if (b) { state.workplace = b.getAttribute('data-wp'); render(); }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#reset')) { state.q = state.dept = state.industry = state.workplace = ''; q.value = ''; render(); }
  });
  render();
})();
