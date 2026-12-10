/* Home: the startup gallery with search, filters, sorting and paging. */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var PAGE = 12;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- state (seeded from the URL so filtered views can be shared) ---------- */
  var qs = UD.qs();
  var state = {
    q: qs.get('q') || '',
    industry: qs.get('industry') || '',
    city: qs.get('city') || '',
    stage: qs.get('stage') || '',
    investor: qs.get('investor') || '',
    sort: qs.get('sort') || 'recent',
    saved: qs.get('saved') === '1',
    limit: PAGE
  };
  if (!UD.industryBySlug[state.industry]) state.industry = '';
  if (!UD.cities.some(function (c) { return c.slug === state.city; })) state.city = '';
  if (UD.stages.indexOf(state.stage) < 0) state.stage = '';
  if (!UD.investorBySlug[state.investor]) state.investor = '';
  if (!UD.sorters[state.sort]) state.sort = 'recent';

  /* ---------- hero ---------- */
  var weekRounds = UD.allRounds.filter(function (x) { return UD.daysBetween(x.round.date, UD.updated) < 7; }).length;
  $('eyebrow').innerHTML = '<span class="pill">New</span> ' + UD.plural(weekRounds, 'round') + ' added in the week to ' + UD.dayMonth(UD.updated);
  $('stats').innerHTML = [
    [UD.totals.startups, 'startups'],
    [UD.money(UD.totals.raised), 'raised in total'],
    [UD.totals.investors, 'investors'],
    [UD.totals.jobs, 'open roles']
  ].map(function (s) { return '<span><b>' + s[0] + '</b>' + s[1] + '</span>'; }).join('');
  $('newsletter').innerHTML = UD.newsletter();

  /* ---------- filtering ---------- */
  function filtered(except) {
    return UD.startups.filter(function (s) {
      return (except === 'industry' || !state.industry || s.industry === state.industry) &&
        (except === 'city' || !state.city || s.citySlug === state.city) &&
        (except === 'stage' || !state.stage || s.stage === state.stage) &&
        (except === 'investor' || !state.investor || s.investorSlugs.indexOf(state.investor) > -1) &&
        (!state.saved || UD.saved.has(s.slug)) &&
        UD.matches(s, state.q);
    });
  }
  function countBy(list, key) {
    var m = {};
    list.forEach(function (s) { var k = typeof key === 'function' ? key(s) : s[key]; (Array.isArray(k) ? k : [k]).forEach(function (x) { m[x] = (m[x] || 0) + 1; }); });
    return m;
  }

  /* ---------- renderers ---------- */
  function renderChips() {
    var base = filtered('industry');
    var counts = countBy(base, 'industry');
    var html = '<button class="chip" type="button" data-industry="" aria-pressed="' + !state.industry + '">All <span class="count">' + base.length + '</span></button>';
    html += UD.industries.map(function (i) {
      var n = counts[i.slug] || 0, on = state.industry === i.slug;
      return '<button class="chip" type="button" data-industry="' + i.slug + '" aria-pressed="' + on + '"' + (!n && !on ? ' disabled' : '') + '>' +
        esc(i.name) + ' <span class="count">' + n + '</span></button>';
    }).join('');
    $('industry-chips').innerHTML = html;
  }

  function fillSelect(el, allLabel, options, value) {
    el.innerHTML = '<option value="">' + allLabel + '</option>' + options.map(function (o) {
      return '<option value="' + esc(o.value) + '"' + (o.value === value ? ' selected' : '') + (o.count === 0 && o.value !== value ? ' disabled' : '') + '>' +
        esc(o.label) + (o.count != null ? ' (' + o.count + ')' : '') + '</option>';
    }).join('');
    el.value = value;
    el.classList.toggle('is-set', !!value);
  }

  function renderSelects() {
    var byCity = countBy(filtered('city'), 'citySlug');
    fillSelect($('f-city'), 'All locations', UD.cities.map(function (c) {
      return { value: c.slug, label: c.name, count: byCity[c.slug] || 0 };
    }), state.city);

    var byStage = countBy(filtered('stage'), 'stage');
    fillSelect($('f-stage'), 'All stages', UD.stages.map(function (st) {
      return { value: st, label: st, count: byStage[st] || 0 };
    }), state.stage);

    var byInv = countBy(filtered('investor'), 'investorSlugs');
    fillSelect($('f-investor'), 'All investors', UD.investors.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (i) {
      return { value: i.slug, label: i.name, count: byInv[i.slug] || 0 };
    }), state.investor);

    $('f-sort').value = state.sort;
    var sb = $('f-saved');
    sb.setAttribute('aria-pressed', String(state.saved));
    sb.innerHTML = UD.icon('heart', 'icon-sm') + 'Saved <span class="count">' + UD.saved.count() + '</span>';
  }

  function activeTags() {
    var tags = [];
    if (state.q) tags.push(['q', '“' + state.q + '”']);
    if (state.industry) tags.push(['industry', UD.industryBySlug[state.industry].name]);
    if (state.city) tags.push(['city', UD.cities.filter(function (c) { return c.slug === state.city; })[0].name]);
    if (state.stage) tags.push(['stage', state.stage]);
    if (state.investor) tags.push(['investor', UD.investorBySlug[state.investor].name]);
    if (state.saved) tags.push(['saved', 'Saved only']);
    return tags;
  }

  function renderResults() {
    var list = filtered().sort(UD.sorters[state.sort]);
    var shown = list.slice(0, state.limit);
    var grid = $('grid');

    if (!list.length) {
      var msg = state.saved && !UD.saved.count()
        ? UD.empty('Nothing saved yet', 'Tap the heart on any startup to keep it here. Saved companies stay in this browser only.', '<button class="btn" type="button" data-clear-all>Browse all startups</button>')
        : UD.empty('No startups match', 'Try a broader search or remove a filter or two.', '<button class="btn" type="button" data-clear-all>Clear all filters</button>');
      grid.innerHTML = msg;
      grid.style.display = 'block';
    } else {
      grid.style.display = '';
      grid.innerHTML = shown.map(UD.card).join('');
    }

    var tags = activeTags();
    $('result-line').innerHTML = '<span>Showing <b>' + shown.length + '</b> of ' + UD.plural(list.length, 'startup') + '</span>' +
      tags.map(function (t) {
        return '<button class="tag-x" type="button" data-clear="' + t[0] + '" aria-label="Remove filter ' + esc(t[1]) + '">' + esc(t[1]) + UD.icon('close') + '</button>';
      }).join('') + (tags.length > 1 ? '<button class="text-btn" type="button" data-clear-all>Clear all</button>' : '');

    $('more-wrap').innerHTML = list.length > shown.length
      ? '<button class="btn btn-lg" type="button" id="more">Show ' + Math.min(PAGE, list.length - shown.length) + ' more ' + UD.icon('arrow', 'icon-sm') + '</button>'
      : '';
  }

  function syncURL() {
    UD.setQS({ q: state.q, industry: state.industry, city: state.city, stage: state.stage, investor: state.investor, sort: state.sort === 'recent' ? '' : state.sort, saved: state.saved });
  }

  function render(keepLimit) {
    if (!keepLimit) state.limit = PAGE;
    renderChips();
    renderSelects();
    renderResults();
    syncURL();
  }

  /* ---------- events ---------- */
  var q = $('q');
  q.value = state.q;
  q.addEventListener('input', UD.debounce(function () { state.q = q.value.trim(); render(); }, 120));

  $('industry-chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-industry]');
    if (!b || b.disabled) return;
    var v = b.getAttribute('data-industry');
    state.industry = state.industry === v ? '' : v;
    render();
  });
  $('f-city').addEventListener('change', function (e) { state.city = e.target.value; render(); });
  $('f-stage').addEventListener('change', function (e) { state.stage = e.target.value; render(); });
  $('f-investor').addEventListener('change', function (e) { state.investor = e.target.value; render(); });
  $('f-sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  $('f-saved').addEventListener('click', function () { state.saved = !state.saved; render(); });

  document.addEventListener('click', function (e) {
    var c = e.target.closest('[data-clear]');
    if (c) {
      var k = c.getAttribute('data-clear');
      state[k] = k === 'saved' ? false : '';
      if (k === 'q') q.value = '';
      render();
      return;
    }
    if (e.target.closest('[data-clear-all]')) {
      state.q = state.industry = state.city = state.stage = state.investor = '';
      state.saved = false;
      q.value = '';
      render();
      return;
    }
    if (e.target.closest('#more')) {
      state.limit += PAGE;
      renderResults();
    }
  });

  document.addEventListener('ud:saved', function () {
    if (state.saved) render(true);
    else renderSelects();
  });

  render();
})();
