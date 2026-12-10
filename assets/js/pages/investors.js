/* Investors directory */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var TYPES = ['VC firm', 'Accelerator', 'Growth fund', 'Angel network'].filter(function (t) {
    return UD.investors.some(function (i) { return i.type === t; });
  });

  var qs = UD.qs();
  var state = { q: qs.get('q') || '', type: qs.get('type') || '', sort: qs.get('sort') || 'active' };
  if (TYPES.indexOf(state.type) < 0) state.type = '';

  var SORTS = {
    active: function (a, b) { return b.portfolio.length - a.portfolio.length || b.led - a.led; },
    leads: function (a, b) { return b.led - a.led || b.portfolio.length - a.portfolio.length; },
    recent: function (a, b) { return a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : 0; },
    name: function (a, b) { return a.name.localeCompare(b.name); }
  };
  if (!SORTS[state.sort]) state.sort = 'active';

  function matches(inv) {
    if (state.type && inv.type !== state.type) return false;
    if (!state.q) return true;
    var hay = [inv.name, inv.type, inv.city, inv.blurb, inv.focus.map(function (f) { return UD.industryBySlug[f] ? UD.industryBySlug[f].name : ''; }).join(' '),
      inv.portfolio.map(function (s) { return s.name; }).join(' ')].join(' ').toLowerCase();
    return state.q.toLowerCase().split(/\s+/).every(function (w) { return hay.indexOf(w) > -1; });
  }

  function card(inv) {
    return '<a class="inv-card" href="' + UD.investorUrl(inv) + '">' +
      '<div class="inv-top">' + UD.avatar(inv, 'sq') + '<div><div class="inv-name">' + esc(inv.name) + '</div>' +
      '<div class="inv-sub">' + esc(inv.type) + ' · ' + esc(inv.city) + '</div></div></div>' +
      '<p class="inv-blurb">' + esc(inv.blurb) + '</p>' +
      '<div class="logo-stack">' + inv.portfolio.slice(0, 6).map(function (s) { return UD.logo(s); }).join('') + '</div>' +
      '<div class="inv-foot"><span><b>' + inv.portfolio.length + '</b> ' + (inv.portfolio.length === 1 ? 'company' : 'companies') + ' · <b>' + inv.led + '</b> led</span>' +
      '<span>Last deal ' + (inv.lastDate ? UD.dayMonth(inv.lastDate) : '—') + '</span></div></a>';
  }

  function render() {
    $('type-chips').innerHTML = ['', ].concat(TYPES).map(function (t) {
      var n = UD.investors.filter(function (i) { return !t || i.type === t; }).length;
      return '<button class="chip" type="button" data-type="' + esc(t) + '" aria-pressed="' + (state.type === t) + '">' + (t || 'All') + ' <span class="count">' + n + '</span></button>';
    }).join('');
    $('f-sort').value = state.sort;

    var list = UD.investors.filter(matches).sort(SORTS[state.sort]);
    $('grid').innerHTML = list.length ? list.map(card).join('')
      : UD.empty('No investors match', 'Try a different name, city or industry.', '<button class="btn" type="button" id="reset">Reset filters</button>');
    $('grid').style.display = list.length ? '' : 'block';
    $('result-line').innerHTML = '<span>' + UD.plural(list.length, 'investor') + '</span>';
    UD.setQS({ q: state.q, type: state.type, sort: state.sort === 'active' ? '' : state.sort });
  }

  var q = $('q');
  q.value = state.q;
  q.addEventListener('input', UD.debounce(function () { state.q = q.value.trim(); render(); }, 120));
  $('type-chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-type]');
    if (b) { state.type = b.getAttribute('data-type'); render(); }
  });
  $('f-sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  document.addEventListener('click', function (e) {
    if (e.target.closest('#reset')) { state.q = ''; state.type = ''; q.value = ''; render(); }
  });
  render();
})();
