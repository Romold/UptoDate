/* About page: fill in live counts from the dataset. */
(function () {
  'use strict';
  var UD = window.UD;
  var el = document.getElementById('data-counts');
  if (el) {
    el.textContent = 'The demo set has ' + UD.plural(UD.totals.startups, 'company', 'companies') + ', ' +
      UD.plural(UD.totals.investors, 'investor') + ', ' + UD.plural(UD.totals.rounds, 'funding round') + ' and ' +
      UD.plural(UD.totals.jobs, 'job listing') + ', all written for this project.';
  }
})();
