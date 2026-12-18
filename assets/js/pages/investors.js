/* Investors — every fund, accelerator and angel network, with the filter sheet. */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var params = UD.qs();

  var all = UD.investors.slice().sort(function (a, b) {
    return b.portfolio.length - a.portfolio.length || (a.lastDate < b.lastDate ? 1 : -1);
  });
  $('hero-sub').textContent = UD.live
    ? UD.totals.investors + ' funds, angels and public investors took part in the rounds we tracked. See who backed whom.'
    : UD.totals.investors + ' funds, accelerators and angel networks backed the companies in the gallery. Here is what each of them tends to look for.';

  var types = [];
  all.forEach(function (i) { if (types.indexOf(i.type) < 0) types.push(i.type); });
  var cities = [];
  all.forEach(function (i) { var c = i.city || i.country; if (c && cities.indexOf(c) < 0) cities.push(c); });
  cities.sort();

  var state = {
    type: params.get('type') || '',
    focus: params.get('focus') || '',
    city: params.get('city') || '',
    q: params.get('q') || ''
  };

  function test(inv, st) {
    var hay = (inv.name + ' ' + inv.type + ' ' + inv.city + ' ' + (inv.country || '') + ' ' + inv.blurb + ' ' + inv.portfolio.map(function (s) { return s.name; }).join(' ')).toLowerCase();
    return (!st.type || inv.type === st.type) &&
      (!st.focus || inv.focus.indexOf(st.focus) > -1) &&
      (!st.city || (inv.city || inv.country) === st.city) &&
      UD.textMatch(hay, st.q);
  }

  var sheet = UD.filterSheet({
    id: 'filters',
    title: 'Filter investors',
    noun: ['investor', 'investors'],
    search: 'Search by name or portfolio company',
    items: all,
    state: state,
    test: test,
    groups: [
      { key: 'type', label: 'Type', options: types.map(function (t) { return { value: t, label: t }; }) },
      { key: 'focus', label: 'Focus', options: UD.industries.map(function (i) { return { value: i.slug, label: i.short }; }) },
      { key: 'city', label: 'Location', options: cities.map(function (c) { return { value: c, label: c }; }) }
    ],
    onChange: render
  });

  function card(inv) {
    var stack = inv.portfolio.slice(0, 4).map(function (s) { return UD.logo(s); }).join('');
    return '<a class="inv-card" href="' + UD.investorUrl(inv) + '">' + UD.avatar(inv) +
      '<div class="inv-name">' + esc(inv.name) + '</div>' +
      '<div class="inv-sub">' + esc([inv.type, inv.city || inv.country || ''].filter(Boolean).join(' · ')) + '</div>' +
      '<p class="inv-blurb">' + esc(UD.investorBlurb(inv)) + '</p>' +
      '<div class="inv-foot"><span class="logo-stack">' + stack + '</span></div>' +
      '<div class="inv-foot" style="margin-top:0;padding-top:0"><b>' + UD.plural(inv.portfolio.length, 'company', 'companies') + '</b> · led ' + UD.plural(inv.led, 'round') +
      (inv.lastDate ? ' · last ' + UD.shortDate(inv.lastDate) : '') + '</div></a>';
  }

  function render() {
    var list = all.filter(function (i) { return test(i, state); });
    $('grid').innerHTML = list.length ? list.map(card).join('') :
      UD.empty('No investors match', 'Try another focus area or location.', '<button class="btn" type="button" data-clear-all>Clear filters</button>');
    UD.resultLine($('result-line'), list.length, all.length, ['investor', 'investors'], sheet);
    UD.setQS(state);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-all]')) sheet.clear();
  });

  render();
})();
