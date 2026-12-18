/* Submit a startup: runs in the browser only. Saves to localStorage and generates a data.js entry. */
(function () {
  'use strict';
  var UD = window.UD, esc = UD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var KEY = 'uptodate:submissions';
  var PALETTE = ['#6d4aff', '#0f9d76', '#ff7a1a', '#e5484d', '#3b82f6', '#14b8a6', '#c026d3', '#ca8a04', '#4f46e5', '#16a34a', '#db2777', '#0891b2'];
  var form = $('submit-form');

  /* ---------- populate selects ---------- */
  $('f-industry').innerHTML = '<option value="">Choose an industry</option>' + UD.industries.map(function (i) {
    return '<option value="' + i.slug + '">' + esc(i.name) + '</option>';
  }).join('');
  $('f-stage').innerHTML = '<option value="">Choose a stage</option>' + UD.stages.map(function (s) { return '<option>' + s + '</option>'; }).join('');
  $('city-list').innerHTML = UD.cities.map(function (c) { return '<option value="' + esc(c.name) + '">'; }).join('');
  $('f-date').max = new Date().toISOString().slice(0, 10);

  var tagline = $('f-tagline');
  tagline.addEventListener('input', function () { $('tagline-count').textContent = tagline.value.length; });

  /* ---------- storage ---------- */
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ } }

  /* ---------- validation ---------- */
  function setError(name, msg) {
    var input = form.elements[name];
    var el = $('e-' + name);
    if (input) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (el) el.textContent = msg || '';
    return !msg;
  }

  function cleanDomain(v) {
    return v.trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/.*$/, '').toLowerCase();
  }

  function validate() {
    var f = form.elements;
    var ok = true;
    var year = new Date().getFullYear();
    ok = setError('name', f.name.value.trim() ? '' : 'Please add the company name.') && ok;
    ok = setError('domain', /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(cleanDomain(f.domain.value)) ? '' : 'Enter a domain like company.com.') && ok;
    ok = setError('tagline', f.tagline.value.trim().length >= 10 ? '' : 'Write at least a short sentence (10+ characters).') && ok;
    ok = setError('industry', f.industry.value ? '' : 'Pick the closest industry.') && ok;
    ok = setError('city', f.city.value.trim() ? '' : 'Where is the company based?') && ok;
    ok = setError('stage', f.stage.value ? '' : 'Pick the stage of the latest round.') && ok;
    var amt = parseFloat(f.amount.value);
    ok = setError('amount', amt > 0 && amt < 100000 ? '' : 'Enter the amount in millions, e.g. 6.5.') && ok;
    ok = setError('date', /^\d{4}-\d{2}-\d{2}$/.test(f.date.value) ? '' : 'When was the round announced?') && ok;
    var fy = f.founded.value ? parseInt(f.founded.value, 10) : null;
    ok = setError('founded', fy === null || (fy >= 1990 && fy <= year) ? '' : 'Use a four-digit year between 1990 and ' + year + '.') && ok;
    var team = f.team.value ? parseInt(f.team.value, 10) : null;
    ok = setError('team', team === null || team > 0 ? '' : 'Team size must be at least 1.') && ok;
    return ok;
  }

  /* ---------- build a data.js entry ---------- */
  function buildEntry() {
    var f = form.elements;
    var name = f.name.value.trim();
    var slug = UD.slugify(name);
    var investorSlugs = f.investors.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean).map(function (n) {
      var known = UD.investors.filter(function (i) { return i.name.toLowerCase() === n.toLowerCase(); })[0];
      return known ? known.slug : UD.slugify(n);
    });
    var founders = f.founders.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
      // "Name, Role" or "Name - Role" (a hyphen inside a name such as Jean-Luc is kept)
      var m = l.match(/^(.*?)\s*(?:,|\s[–—-]\s)\s*(.*)$/);
      return m ? [m[1], m[2] || 'Co-founder'] : [l, 'Co-founder'];
    });
    var date = f.date.value;
    return {
      slug: slug,
      name: name,
      industry: f.industry.value,
      city: f.city.value.trim(),
      founded: f.founded.value ? parseInt(f.founded.value, 10) : parseInt(date.slice(0, 4), 10),
      team: f.team.value ? parseInt(f.team.value, 10) : 1,
      color: PALETTE[UD.hash(slug) % PALETTE.length],
      domain: cleanDomain(f.domain.value),
      tagline: f.tagline.value.trim(),
      about: f.about.value.trim() || f.tagline.value.trim() + '.',
      tags: [],
      founders: founders,
      rounds: [[f.stage.value, Math.round(parseFloat(f.amount.value) * 100) / 100, date, investorSlugs.length ? investorSlugs : ['unknown-investor']]
        .concat(UD.live ? [{ currency: 'USD', sources: [] }] : [])], // tracked data keeps a currency per round; the form asks for US$
      jobs: []
    };
  }

  function toSnippet(e) {
    var J = JSON.stringify;
    if (UD.live) return J(e, null, 2) + ',';
    return '{\n' +
      '  slug: ' + J(e.slug) + ', name: ' + J(e.name) + ', industry: ' + J(e.industry) + ', city: ' + J(e.city) +
      ', founded: ' + e.founded + ', team: ' + e.team + ', color: ' + J(e.color) + ', domain: ' + J(e.domain) + ',\n' +
      '  tagline: ' + J(e.tagline) + ',\n' +
      '  about: ' + J(e.about) + ',\n' +
      '  tags: ' + J(e.tags) + ',\n' +
      '  founders: ' + J(e.founders) + ',\n' +
      '  rounds: ' + J(e.rounds).replace(/,/g, ', ') + ',\n' +
      '  jobs: []\n' +
      '},';
  }

  function notes(e) {
    var out = [];
    if (UD.startupBySlug[e.slug]) out.push('A startup with the slug “' + e.slug + '” already exists — change the slug before adding it.');
    var unknownInv = e.rounds[0][3].filter(function (v) { return !UD.investorBySlug[v]; });
    if (unknownInv.length) out.push((UD.live ? 'Add these investors to the add.investors list in data/overrides.json first: ' : 'Add these investors to the investors list first: ') + unknownInv.join(', ') + '.');
    if (!UD.live && !Object.prototype.hasOwnProperty.call(window.UPTODATE_DATA.cities, e.city)) out.push('Add “' + e.city + '” to the cities map with its country.');
    return out;
  }

  /* ---------- render ---------- */
  function renderMine() {
    var list = load();
    $('mine').innerHTML = list.length ? '<div class="rows">' + list.map(function (x, i) {
      return '<div class="row"><div><div class="row-title">' + esc(x.entry.name) + '</div><div class="row-sub">' + esc(x.entry.rounds[0][0]) + ' · ' + UD.money(x.entry.rounds[0][1]) + ' · sent ' + esc(x.sent) + '</div></div>' +
        '<div class="row-end"><button class="icon-btn" type="button" data-show="' + i + '" aria-label="Show data entry for ' + esc(x.entry.name) + '" title="Show entry">' + UD.icon('copy', 'icon-sm') + '</button>' +
        '<button class="icon-btn" type="button" data-remove="' + i + '" aria-label="Delete ' + esc(x.entry.name) + '" title="Delete">' + UD.icon('trash', 'icon-sm') + '</button></div></div>';
    }).join('') + '</div>' : '<p class="secondary" style="font-size:15px">Nothing yet. Anything you send appears here, stored only in this browser.</p>';
  }

  function showResult(entry) {
    var snippet = toSnippet(entry);
    var n = notes(entry);
    var r = $('result');
    r.hidden = false;
    r.innerHTML = '<h2 style="display:flex;gap:10px;align-items:center">' + UD.icon('check', 'icon') + ' Thanks, ' + esc(entry.name) + ' is in the queue</h2>' +
      '<p class="secondary" style="margin-bottom:16px">' + (UD.live
        ? 'To publish it, add this entry to the <code>add.startups</code> list in <code>data/overrides.json</code> (the daily update rebuilds <code>assets/js/data.js</code> from it), then run <code>node pipeline/run.mjs --regenerate</code> and <code>npm run check</code>.'
        : 'To publish it, paste this entry into the <code>startups</code> array in <code>assets/js/data.js</code>, then run <code>npm run check</code>.') + '</p>' +
      (n.length ? '<ul class="secondary" style="margin:0 0 16px;padding-left:20px;font-size:15px">' + n.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') +
      '<pre class="code">' + esc(snippet) + '</pre>' +
      '<div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><button class="btn" type="button" data-copy="' + esc(snippet) + '" data-copied="Entry copied">' + UD.icon('copy', 'icon-sm') + 'Copy entry</button>' +
      '<button class="btn" type="button" id="another">' + UD.icon('plus', 'icon-sm') + 'Submit another</button></div>';
    r.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate()) {
      var bad = form.querySelector('[aria-invalid="true"]');
      if (bad) bad.focus();
      return;
    }
    var entry = buildEntry();
    var list = load();
    list.unshift({ sent: UD.date(new Date().toISOString().slice(0, 10)), entry: entry });
    store(list.slice(0, 50));
    renderMine();
    form.hidden = true;
    showResult(entry);
  });

  form.addEventListener('input', function (e) {
    if (e.target.getAttribute('aria-invalid') === 'true') setError(e.target.name, '');
  });

  document.addEventListener('click', function (e) {
    if (e.target.closest('#another')) {
      form.reset();
      $('tagline-count').textContent = '0';
      form.hidden = false;
      $('result').hidden = true;
      $('f-name').focus();
      return;
    }
    var show = e.target.closest('[data-show]');
    if (show) {
      var item = load()[+show.getAttribute('data-show')];
      if (item) { form.hidden = true; showResult(item.entry); }
      return;
    }
    var rm = e.target.closest('[data-remove]');
    if (rm) {
      var list = load();
      list.splice(+rm.getAttribute('data-remove'), 1);
      store(list);
      renderMine();
      UD.toast('Submission deleted');
    }
  });

  renderMine();
})();
