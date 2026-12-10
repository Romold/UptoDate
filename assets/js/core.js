/*
 * UptoDate — shared core
 * Helpers, data indexes, generated artwork (logos + website previews),
 * site chrome (header/footer), saved list, theme toggle and toasts.
 * Classic script, no modules and no dependencies, so the site also works
 * when opened directly from disk (file://).
 */
(function () {
  'use strict';

  var RAW = window.UPTODATE_DATA;
  var UD = (window.UD = {});

  /* ------------------------------------------------------------------
   * Small utilities
   * ------------------------------------------------------------------ */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  UD.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; });
  };
  UD.slugify = function (s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };
  UD.hash = function (s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  function trim1(n) { return String(Math.round(n * 10) / 10); }
  /** amount is in millions of USD */
  UD.money = function (m) {
    if (m >= 1000) return '$' + trim1(m / 1000) + 'B';
    if (m >= 1) return '$' + trim1(m) + 'M';
    return '$' + Math.round(m * 1000) + 'K';
  };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function parts(iso) { var p = iso.split('-'); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; }
  UD.date = function (iso) { var p = parts(iso); return MON[p.m] + ' ' + p.d + ', ' + p.y; };
  UD.dayMonth = function (iso) { var p = parts(iso); return MON[p.m] + ' ' + p.d; };
  UD.month = function (iso) { var p = parts(iso); return MONTH[p.m] + ' ' + p.y; };
  UD.daysBetween = function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); };
  UD.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
  UD.list = function (items) {
    if (items.length < 2) return items.join('');
    return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  };
  UD.qs = function () { return new URLSearchParams(window.location.search); };
  /** Update the query string without reloading. Silently skipped where the browser forbids it (some file:// setups). */
  UD.setQS = function (params) {
    var sp = new URLSearchParams();
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v !== '' && v != null && v !== false) sp.set(k, v === true ? '1' : v);
    });
    var q = sp.toString();
    try { history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash); } catch (e) { /* ignore */ }
  };
  UD.inkFor = function (hex) {
    var n = parseInt(hex.slice(1), 16);
    var lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    return lum > 0.62 ? '#16161a' : '#ffffff';
  };
  UD.initials = function (name) {
    return name.replace(/&/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  };
  UD.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  };

  /* ------------------------------------------------------------------
   * Data: indexes and derived fields
   * ------------------------------------------------------------------ */
  UD.updated = RAW.updated;
  UD.stages = RAW.stages.slice();
  UD.industries = RAW.industries.map(function (i) { return Object.assign({ short: i.name }, i, { startups: [] }); });
  UD.industryBySlug = {};
  UD.industries.forEach(function (i) { UD.industryBySlug[i.slug] = i; });

  UD.investors = RAW.investors.map(function (i) { return Object.assign({}, i, { portfolio: [], rounds: [], led: 0 }); });
  UD.investorBySlug = {};
  UD.investors.forEach(function (i) { UD.investorBySlug[i.slug] = i; });

  UD.startups = RAW.startups.map(function (s, idx) {
    var rounds = s.rounds.map(function (r) {
      return { stage: r[0], amount: r[1], date: r[2], investors: r[3].slice(), lead: r[3][0] };
    }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var latest = rounds[rounds.length - 1];
    var invs = [];
    rounds.slice().reverse().forEach(function (r) { r.investors.forEach(function (v) { if (invs.indexOf(v) < 0) invs.push(v); }); });
    var ind = UD.industryBySlug[s.industry];
    var out = Object.assign({}, s, {
      idx: idx,
      rounds: rounds,
      latest: latest,
      stage: latest.stage,
      stageIdx: RAW.stages.indexOf(latest.stage),
      raised: rounds.reduce(function (n, r) { return n + r.amount; }, 0),
      lastDate: latest.date,
      investorSlugs: invs,
      citySlug: UD.slugify(s.city),
      country: RAW.cities[s.city] || '',
      industryObj: ind,
      founders: (s.founders || []).map(function (f) { return { name: f[0], role: f[1] }; }),
      jobs: (s.jobs || []).map(function (j) { return { title: j[0], dept: j[1], location: j[2], workplace: j[3] }; })
    });
    out.haystack = [
      s.name, s.tagline, s.about, s.city, out.country, ind ? ind.name : '', (s.tags || []).join(' '),
      latest.stage, out.founders.map(function (f) { return f.name; }).join(' '),
      invs.map(function (v) { return UD.investorBySlug[v] ? UD.investorBySlug[v].name : ''; }).join(' ')
    ].join(' ').toLowerCase();
    return out;
  });
  UD.startupBySlug = {};
  UD.startups.forEach(function (s) {
    UD.startupBySlug[s.slug] = s;
    if (s.industryObj) s.industryObj.startups.push(s);
    s.rounds.forEach(function (r) {
      r.investors.forEach(function (v, i) {
        var inv = UD.investorBySlug[v];
        if (!inv) return;
        inv.rounds.push({ startup: s, round: r, led: i === 0 });
        if (i === 0) inv.led++;
        if (inv.portfolio.indexOf(s) < 0) inv.portfolio.push(s);
      });
    });
  });
  UD.investors.forEach(function (inv) {
    inv.rounds.sort(function (a, b) { return a.round.date < b.round.date ? 1 : -1; });
    inv.portfolio.sort(function (a, b) { return a.lastDate < b.lastDate ? 1 : -1; });
    inv.lastDate = inv.rounds.length ? inv.rounds[0].round.date : '';
  });

  UD.cities = (function () {
    var map = {};
    UD.startups.forEach(function (s) {
      if (!map[s.citySlug]) map[s.citySlug] = { slug: s.citySlug, name: s.city, country: s.country, startups: [] };
      map[s.citySlug].startups.push(s);
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.startups.length - a.startups.length || a.name.localeCompare(b.name); });
  })();

  UD.allRounds = [];
  UD.startups.forEach(function (s) { s.rounds.forEach(function (r) { UD.allRounds.push({ startup: s, round: r }); }); });
  UD.allRounds.sort(function (a, b) {
    return a.round.date < b.round.date ? 1 : a.round.date > b.round.date ? -1 : b.round.amount - a.round.amount;
  });

  UD.allJobs = [];
  UD.startups.forEach(function (s) { s.jobs.forEach(function (j) { UD.allJobs.push(Object.assign({ startup: s }, j)); }); });

  UD.totals = {
    startups: UD.startups.length,
    investors: UD.investors.length,
    jobs: UD.allJobs.length,
    rounds: UD.allRounds.length,
    raised: UD.allRounds.reduce(function (n, x) { return n + x.round.amount; }, 0)
  };

  UD.matches = function (s, q) {
    if (!q) return true;
    return q.toLowerCase().split(/\s+/).filter(Boolean).every(function (w) { return s.haystack.indexOf(w) > -1; });
  };

  UD.sorters = {
    recent: function (a, b) { return a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : b.latest.amount - a.latest.amount; },
    raised: function (a, b) { return b.raised - a.raised; },
    round: function (a, b) { return b.latest.amount - a.latest.amount; },
    founded: function (a, b) { return b.founded - a.founded || a.name.localeCompare(b.name); },
    name: function (a, b) { return a.name.localeCompare(b.name); }
  };

  /* ------------------------------------------------------------------
   * Icons — simple stroke icons drawn for this project
   * ------------------------------------------------------------------ */
  var ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    heart: '<path d="M12 20.3s-7.6-4.6-7.6-10.4A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.6 2.6c0 5.8-7.6 10.4-7.6 10.4z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"/>',
    moon: '<path d="M20 14.6A8.2 8.2 0 0 1 9.4 4a8.2 8.2 0 1 0 10.6 10.6z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    users: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.8c1.9.6 3.1 2.2 3.5 4.7"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
    layers: '<path d="M12 3.5 3 8l9 4.5L21 8z"/><path d="M3 12.5 12 17l9-4.5M3 16.5 12 21l9-4.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>',
    building: '<rect x="4" y="3.5" width="11" height="17" rx="1.5"/><path d="M15 9h3.5A1.5 1.5 0 0 1 20 10.5v10H4M8 7.5h3M8 11.5h3M8 15.5h3"/>'
  };
  UD.icon = function (name, cls) {
    return '<svg class="' + (cls || 'icon') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  /* ------------------------------------------------------------------
   * Generated logos — a geometric glyph picked from the company slug
   * ------------------------------------------------------------------ */
  var GLYPHS = [
    '<circle cx="12" cy="12" r="7.5"/>',
    '<path d="M12 3.5 21 19.5H3z"/>',
    '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/>',
    '<rect x="3" y="4" width="18" height="4.2" rx="2.1"/><rect x="3" y="10" width="13" height="4.2" rx="2.1"/><rect x="3" y="16" width="7.5" height="4.2" rx="2.1"/>',
    '<path fill-rule="evenodd" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/>',
    '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6" opacity=".55"/>',
    '<path d="M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"/>',
    '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.5" opacity=".55"/>',
    '<path d="M2.5 14.5c3.2-6 6.3-6 9.5 0s6.3 6 9.5 0V21h-19z"/>',
    '<path d="M12 3a9 9 0 0 1 0 18z"/><path d="M12 3a9 9 0 0 0 0 18z" opacity=".5"/>',
    '<path d="M4 21V11a8 8 0 0 1 16 0v10h-5.2v-9.6a2.8 2.8 0 0 0-5.6 0V21z"/>',
    '<path d="M3 12 12 3l9 9-4.5 4.5L12 12l-4.5 4.5z"/><path d="M7.5 16.5 12 21l4.5-4.5L12 12z" opacity=".55"/>'
  ];
  UD.glyph = function (slug) {
    return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + GLYPHS[UD.hash(slug) % GLYPHS.length] + '</svg>';
  };
  UD.logo = function (s, extraClass) {
    return '<span class="logo' + (extraClass ? ' ' + extraClass : '') + '" style="--brand:' + s.color + ';--ink:' + UD.inkFor(s.color) + '" aria-hidden="true">' + UD.glyph(s.slug) + '</span>';
  };
  UD.avatar = function (inv, extraClass) {
    return '<span class="avatar' + (extraClass ? ' ' + extraClass : '') + '" style="--c:' + inv.color + '" aria-hidden="true">' + UD.esc(UD.initials(inv.name)) + '</span>';
  };

  /* ------------------------------------------------------------------
   * Generated website previews — drawn with CSS, no screenshots used
   * ------------------------------------------------------------------ */
  var CTA = ['Get started', 'Book a demo', 'Try it free', 'Join the waitlist', 'Start building', 'See it live'];
  var KPI = ['+42%', '3.1×', '98.6%', '12.4k', '−63%', '4.8×', '24/7', '0.4s'];
  UD.preview = function (s, opts) {
    opts = opts || {};
    var h = UD.hash(s.slug + ':pv');
    var v = opts.variant != null ? opts.variant : h % 4;
    var esc = UD.esc;
    var cta = CTA[h % CTA.length];
    var nav = '<div class="pv-nav"><span class="pv-mark">' + UD.glyph(s.slug) + '</span><span class="pv-name">' + esc(s.name) + '</span>' +
      '<span class="pv-links"><i></i><i></i><i></i></span><span class="pv-btn">Sign up</span></div>';
    var hero = '<div class="pv-hero"><div class="pv-h">' + esc(s.tagline) + '</div><div class="pv-lines"><i></i><i></i></div>' +
      '<div class="pv-ctas"><span class="pv-btn">' + cta + '</span><span class="pv-btn ghost">Learn more</span></div></div>';
    var extra = '';
    if (v === 0) {
      extra = '<div class="pv-app"><div class="pv-app-side"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<div class="pv-app-main"><div class="pv-app-row"><b></b><b></b><b></b></div><div class="pv-app-list"><i style="width:92%"></i><i style="width:76%"></i><i style="width:84%"></i><i style="width:58%"></i></div></div></div>';
    } else if (v === 1) {
      extra = '<div class="pv-feats">' + [0, 1, 2].map(function () { return '<div class="pv-feat"><b></b><i></i><i></i></div>'; }).join('') + '</div>';
    } else if (v === 2) {
      var bars = '';
      for (var i = 0; i < 7; i++) bars += '<i style="height:' + (28 + ((h >>> (i * 3)) % 64)) + '%"></i>';
      extra = '<div class="pv-chart"><div class="k">' + KPI[(h >>> 5) % KPI.length] + '</div><div class="l"></div><div class="pv-bars">' + bars + '</div></div>';
    } else {
      extra = '<div class="pv-rings"><i></i><i></i><i></i></div><div class="pv-float"><b></b><i></i><i style="width:70%"></i></div>' +
        '<div class="pv-logos"><i></i><i></i><i></i><i></i></div>';
    }
    var chrome = opts.chrome ? '<div class="pv-chrome"><i></i><i></i><i></i><span>' + esc(s.domain) + '</span></div>' : '';
    return '<div class="pv pv-v' + v + '" style="--brand:' + s.color + ';--ink:' + UD.inkFor(s.color) + '" role="img" aria-label="Illustrated preview of the ' + esc(s.name) + ' website">' +
      chrome + '<div class="pv-page">' + nav + hero + extra + '</div></div>';
  };

  /* ------------------------------------------------------------------
   * Reusable pieces of markup
   * ------------------------------------------------------------------ */
  UD.startupUrl = function (s) { return 'startup.html?s=' + encodeURIComponent(s.slug); };
  UD.investorUrl = function (inv) { return 'investor.html?i=' + encodeURIComponent(inv.slug); };

  UD.saveBtn = function (s, withText) {
    var on = UD.saved.has(s.slug);
    if (withText) {
      return '<button class="btn" type="button" data-save="' + s.slug + '" data-name="' + UD.esc(s.name) + '" data-text="1" aria-pressed="' + on + '">' +
        UD.icon('heart', 'icon-sm') + '<span>' + (on ? 'Saved' : 'Save') + '</span></button>';
    }
    return '<button class="save-btn" type="button" data-save="' + s.slug + '" data-name="' + UD.esc(s.name) + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Remove ' + UD.esc(s.name) + ' from saved' : 'Save ' + UD.esc(s.name)) + '">' + UD.icon('heart') + '</button>';
  };

  UD.card = function (s) {
    var esc = UD.esc;
    return '<article class="card">' + UD.preview(s) +
      '<div class="card-body"><div class="card-top">' + UD.logo(s) +
      '<a class="card-link card-name" href="' + UD.startupUrl(s) + '">' + esc(s.name) + '</a>' + UD.saveBtn(s) + '</div>' +
      '<p class="card-tagline">' + esc(s.tagline) + '</p>' +
      '<div class="card-meta"><span class="meta strong">' + esc(s.stage) + ' · ' + UD.money(s.latest.amount) + '</span>' +
      '<span class="meta">' + UD.icon('pin') + esc(s.city) + '</span>' +
      '<span class="meta">' + esc(s.industryObj ? s.industryObj.short : '') + '</span></div></div></article>';
  };

  UD.investorLinks = function (slugs) {
    return UD.list(slugs.map(function (v) {
      var inv = UD.investorBySlug[v];
      return inv ? '<a href="' + UD.investorUrl(inv) + '">' + UD.esc(inv.name) + '</a>' : UD.esc(v);
    }));
  };

  UD.empty = function (title, text, action) {
    return '<div class="empty"><h3>' + UD.esc(title) + '</h3><p>' + UD.esc(text) + '</p>' + (action || '') + '</div>';
  };

  UD.newsletter = function () {
    return '<section class="newsletter" aria-labelledby="nl-title"><div><h2 id="nl-title">One email a week. Every new round.</h2>' +
      '<p>A short Friday digest of the companies added to the gallery, grouped by what they build. Easy to skim, easy to leave.</p></div>' +
      '<form data-newsletter novalidate><label class="sr-only" for="nl-email">Email address</label>' +
      '<input id="nl-email" name="email" type="email" placeholder="you@company.com" autocomplete="email" required>' +
      '<button class="btn btn-accent" type="submit">Subscribe</button><p class="nl-msg" role="status" aria-live="polite"></p></form></section>';
  };

  /* ------------------------------------------------------------------
   * Saved startups (stored in this browser only)
   * ------------------------------------------------------------------ */
  var SAVED_KEY = 'uptodate:saved';
  function loadSaved() {
    try { var v = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); return Array.isArray(v) ? v.filter(function (x) { return UD.startupBySlug[x]; }) : []; }
    catch (e) { return []; }
  }
  var saved = loadSaved();
  UD.saved = {
    has: function (slug) { return saved.indexOf(slug) > -1; },
    list: function () { return saved.slice(); },
    count: function () { return saved.length; },
    toggle: function (slug) {
      var i = saved.indexOf(slug);
      if (i > -1) saved.splice(i, 1); else saved.push(slug);
      try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch (e) { /* private mode */ }
      syncSaved();
      document.dispatchEvent(new CustomEvent('ud:saved', { detail: { slug: slug, saved: i < 0 } }));
      return i < 0;
    }
  };
  function syncSaved() {
    document.querySelectorAll('[data-save]').forEach(function (b) {
      var on = UD.saved.has(b.getAttribute('data-save'));
      var name = b.getAttribute('data-name') || '';
      b.setAttribute('aria-pressed', String(on));
      if (b.hasAttribute('data-text')) {
        var span = b.querySelector('span'); if (span) span.textContent = on ? 'Saved' : 'Save';
      } else {
        b.setAttribute('aria-label', on ? 'Remove ' + name + ' from saved' : 'Save ' + name);
      }
    });
    document.querySelectorAll('[data-saved-count]').forEach(function (el) {
      el.textContent = String(saved.length);
      el.hidden = saved.length === 0;
    });
  }
  UD.syncSaved = syncSaved;
  window.addEventListener('storage', function (e) {
    if (e.key === SAVED_KEY) { saved = loadSaved(); syncSaved(); document.dispatchEvent(new CustomEvent('ud:saved', { detail: {} })); }
  });

  /* ------------------------------------------------------------------
   * Toast + clipboard
   * ------------------------------------------------------------------ */
  var toastEl, toastTimer;
  UD.toast = function (msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  };
  UD.copy = function (text) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
      return ok ? Promise.resolve() : Promise.reject(new Error('copy failed'));
    }
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(fallback);
    return fallback();
  };

  /* ------------------------------------------------------------------
   * Site chrome
   * ------------------------------------------------------------------ */
  var NAV = [
    ['index.html', 'Startups', 'startups'],
    ['categories.html', 'Categories', 'categories'],
    ['investors.html', 'Investors', 'investors'],
    ['jobs.html', 'Jobs', 'jobs'],
    ['news.html', 'Funding feed', 'news'],
    ['about.html', 'About', 'about']
  ];
  var BRAND = '<a class="brand" href="index.html" aria-label="UptoDate home">' +
    '<svg class="brand-mark" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" style="fill:var(--accent)"/>' +
    '<path d="M10.5 21.5 21 11M13.5 10.5H21.5V18.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<span class="brand-word">Upto<b>Date</b></span></a>';

  function headerHTML(active) {
    var links = NAV.map(function (n) {
      return '<a href="' + n[0] + '"' + (n[2] === active ? ' aria-current="page"' : '') + '>' + n[1] + '</a>';
    }).join('');
    return '<a class="skip-link" href="#main">Skip to content</a>' +
      '<div class="demo-banner">Demo build: every startup, founder and investor on this site is fictional. <a href="about.html#data">Why?</a></div>' +
      '<header class="site-header"><div class="container header-inner">' + BRAND +
      '<nav class="nav" aria-label="Main">' + links + '</nav>' +
      '<div class="header-actions">' +
      '<a class="icon-btn" href="index.html?saved=1" aria-label="Saved startups" title="Saved startups">' + UD.icon('heart') + '<span class="badge-dot" data-saved-count hidden>0</span></a>' +
      '<button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="Toggle dark mode" title="Toggle dark mode">' + UD.icon('sun', 'icon sun') + UD.icon('moon', 'icon moon') + '</button>' +
      '<a class="btn btn-primary btn-sm submit-link" href="submit.html">' + UD.icon('plus', 'icon-sm') + 'Submit a startup</a>' +
      '<button class="icon-btn menu-btn" type="button" data-menu-toggle aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">' + UD.icon('menu') + '</button>' +
      '</div></div>' +
      '<nav class="container mobile-nav" id="mobile-nav" aria-label="Mobile">' + links + '<a href="submit.html">Submit a startup</a></nav></header>';
  }

  function footerHTML() {
    var topInd = UD.industries.slice().sort(function (a, b) { return b.startups.length - a.startups.length; }).slice(0, 5);
    return '<footer class="site-footer"><div class="container"><div class="footer-grid">' +
      '<div class="footer-about">' + BRAND + '<p>A hand-built directory of young companies that have just closed a round, the investors behind them and the roles they are hiring for.</p></div>' +
      '<div><h4>Browse</h4><ul><li><a href="index.html">All startups</a></li><li><a href="categories.html">Categories</a></li><li><a href="investors.html">Investors</a></li><li><a href="jobs.html">Jobs</a></li><li><a href="news.html">Funding feed</a></li></ul></div>' +
      '<div><h4>Industries</h4><ul>' + topInd.map(function (i) { return '<li><a href="index.html?industry=' + i.slug + '">' + UD.esc(i.name) + '</a></li>'; }).join('') + '</ul></div>' +
      '<div><h4>Project</h4><ul><li><a href="about.html">About</a></li><li><a href="about.html#credits">Credits &amp; sources</a></li><li><a href="submit.html">Submit a startup</a></li><li><a href="index.html?saved=1">Saved startups</a></li></ul></div>' +
      '</div><div class="footer-bottom"><span>© ' + new Date().getFullYear() + ' UptoDate. Original code, copy and artwork; sample data is fictional.</span>' +
      '<span>Concept inspired by <a href="https://startups.gallery/" target="_blank" rel="noopener">startups.gallery</a>. Not affiliated.</span></div></div></footer>';
  }

  /* ------------------------------------------------------------------
   * Global behaviour (event delegation)
   * ------------------------------------------------------------------ */
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('uptodate:theme', t); } catch (e) { /* ignore */ }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    var save = t.closest('[data-save]');
    if (save) {
      e.preventDefault();
      var on = UD.saved.toggle(save.getAttribute('data-save'));
      save.classList.remove('pop'); void save.offsetWidth; save.classList.add('pop');
      UD.toast((on ? 'Saved ' : 'Removed ') + save.getAttribute('data-name'));
      return;
    }
    if (t.closest('[data-theme-toggle]')) {
      setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
      return;
    }
    var menu = t.closest('[data-menu-toggle]');
    if (menu) {
      var header = menu.closest('.site-header');
      var open = header.classList.toggle('open');
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      menu.innerHTML = UD.icon(open ? 'close' : 'menu');
      return;
    }
    var cp = t.closest('[data-copy]');
    if (cp) {
      var text = cp.getAttribute('data-copy') || window.location.href;
      UD.copy(text).then(function () { UD.toast(cp.getAttribute('data-copied') || 'Link copied'); }, function () { UD.toast('Could not copy — select and copy manually'); });
    }
  });

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.hasAttribute('data-newsletter')) return;
    e.preventDefault();
    var input = form.querySelector('input[type=email]');
    var msg = form.querySelector('.nl-msg');
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
    input.setAttribute('aria-invalid', String(!ok));
    if (!ok) { msg.textContent = 'Please enter a valid email address.'; input.focus(); return; }
    // Demo only: nothing is stored or sent. See README → "Making it real".
    msg.textContent = 'Thanks! This is a demo, so no email was sent or stored.';
    form.reset();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) return;
    var search = document.querySelector('[data-search]');
    if (search) { e.preventDefault(); search.focus(); }
  });

  /* ------------------------------------------------------------------
   * Mount chrome around <main id="main">
   * ------------------------------------------------------------------ */
  UD.setTitle = function (t) { document.title = t ? t + ' · UptoDate' : 'UptoDate'; };
  (function mount() {
    var main = document.getElementById('main');
    if (!main) return;
    main.insertAdjacentHTML('beforebegin', headerHTML(document.body.getAttribute('data-page')));
    main.insertAdjacentHTML('afterend', footerHTML());
    syncSaved();
  })();
})();
