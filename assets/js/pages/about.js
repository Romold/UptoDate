/* About page: show the text that matches the data (tracked or demo) and fill in live counts. */
(function () {
  'use strict';
  var UD = window.UD;
  var mode = UD.live ? 'live' : 'demo';
  Array.prototype.forEach.call(document.querySelectorAll('[data-when]'), function (el) {
    el.hidden = el.getAttribute('data-when') !== mode;
  });
  var text = UD.live
    ? 'Right now the gallery has ' + UD.plural(UD.totals.startups, 'company', 'companies') + ', ' +
      UD.plural(UD.totals.investors, 'investor') + ' and ' + UD.plural(UD.totals.rounds, 'funding round') + '. Last updated ' + UD.date(UD.updated) + '.'
    : 'The demo set has ' + UD.plural(UD.totals.startups, 'company', 'companies') + ', ' +
      UD.plural(UD.totals.investors, 'investor') + ', ' + UD.plural(UD.totals.rounds, 'funding round') + ' and ' +
      UD.plural(UD.totals.jobs, 'job listing') + ', all written for this project.';
  Array.prototype.forEach.call(document.querySelectorAll('[data-counts]'), function (el) { el.textContent = text; });
})();
