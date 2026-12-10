/* Categories: browse by industry, city and stage */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;

  document.getElementById('industries').innerHTML = UD.industries.slice()
    .sort(function (a, b) { return b.startups.length - a.startups.length || a.name.localeCompare(b.name); })
    .map(function (i) {
      var list = i.startups.slice().sort(UD.sorters.recent);
      var raised = list.reduce(function (n, s) { return n + s.raised; }, 0);
      var color = list[0] ? list[0].color : '#888';
      return '<a class="cat-card" href="index.html?industry=' + i.slug + '" style="--c:' + color + '"><span class="cat-glow"></span>' +
        '<h3>' + esc(i.name) + '</h3><p>' + esc(i.blurb) + '</p>' +
        '<div class="cat-foot"><span><b>' + UD.plural(list.length, 'startup') + '</b> · ' + UD.money(raised) + ' raised</span>' +
        '<span class="logo-stack">' + list.slice(0, 4).map(function (s) { return UD.logo(s); }).join('') + '</span></div></a>';
    }).join('');

  document.getElementById('cities').innerHTML = UD.cities.map(function (c) {
    return '<a class="city" href="index.html?city=' + c.slug + '"><div><b>' + esc(c.name) + '</b><br><span>' + esc(c.country) + '</span></div>' +
      '<span class="n">' + c.startups.length + '</span></a>';
  }).join('');

  var byStage = UD.stages.map(function (st) {
    var list = UD.startups.filter(function (s) { return s.stage === st; });
    return { stage: st, n: list.length };
  });
  var max = Math.max.apply(null, byStage.map(function (x) { return x.n; })) || 1;
  document.getElementById('stages').innerHTML = byStage.map(function (x) {
    return '<a class="bar-row" href="index.html?stage=' + encodeURIComponent(x.stage) + '"><span>' + esc(x.stage) + '</span>' +
      '<span class="bar-track"><span class="bar-fill" style="width:' + Math.max(2, Math.round(x.n / max * 100)) + '%"></span></span>' +
      '<span class="num">' + UD.plural(x.n, 'co.', 'cos.') + '</span></a>';
  }).join('');
})();
