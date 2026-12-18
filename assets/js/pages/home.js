/* Explore — hero, funding ticker, startup gallery and the filter sheet. */
(function () {
  'use strict';
  var UD = window.UD;
  var $ = function (id) { return document.getElementById(id); };
  var params = UD.qs();

  $('hero-sub').textContent = UD.live
    ? 'A calm gallery of ' + UD.totals.startups + ' European startups and the rounds that got them here, updated every day from startup news.'
    : 'A calm, hand-picked gallery of ' + UD.totals.startups +
      ' promising young companies, the rounds that got them here and the roles they are hiring for.';

  // Ticker: the 45 most recent rounds, 15 per row.
  $('ticker').outerHTML = UD.ticker(UD.allRounds.slice(0, 45));
  UD.paceTicker(document.querySelector('.ticker'), 20); // about 20px per second

  var all = UD.startups.slice().sort(UD.byRecent);
  var state = {
    industry: params.get('industry') || '',
    stage: params.get('stage') || '',
    city: params.get('city') || '',
    q: params.get('q') || ''
  };

  function test(s, st) {
    return (!st.industry || s.industry === st.industry) &&
      (!st.stage || s.stage === st.stage) &&
      (!st.city || s.citySlug === st.city) &&
      UD.textMatch(s.haystack, st.q);
  }

  var sheet = UD.filterSheet({
    id: 'filters',
    title: 'Filter startups',
    noun: ['startup', 'startups'],
    search: 'Search by name, idea, founder or investor',
    items: all,
    state: state,
    test: test,
    groups: [
      { key: 'industry', label: 'Industry', options: UD.industries.map(function (i) { return { value: i.slug, label: i.short }; }) },
      { key: 'stage', label: 'Latest round', options: UD.stages.map(function (s) { return { value: s, label: s }; }) },
      { key: 'city', label: 'Location', options: UD.cities.map(function (c) { return { value: c.slug, label: c.name }; }) }
    ],
    onChange: render
  });

  function render() {
    var list = all.filter(function (s) { return test(s, state); });
    $('cards').innerHTML = list.length ? list.map(UD.card).join('') :
      UD.empty('No startups match', 'Try removing a filter or searching for something broader.', '<button class="btn" type="button" data-clear-all>Clear filters</button>');
    UD.resultLine($('result-line'), list.length, all.length, ['startup', 'startups'], sheet);
    UD.setQS(state);
  }

  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-clear-all]')) sheet.clear();
  });

  render();
})();
