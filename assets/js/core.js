/*
 * UptoDate — shared core
 * Helpers, data indexes, generated artwork (company icons + painterly
 * cover images), the funding ticker, cards, the filter sheet, the join
 * dialog and the header/footer. Classic script with no modules and no
 * dependencies, so the site also works when opened straight from disk.
 */
(function () {
  'use strict';

  var RAW = window.UPTODATE_DATA;
  var UD = (window.UD = {});

  /* ------------------------------------------------------------------
   * Small utilities
   * ------------------------------------------------------------------ */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  UD.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  UD.slugify = function (s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
      .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  };
  UD.hash = function (s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };
  /** Small seeded random generator (mulberry32) so artwork is stable per company. */
  UD.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  function r1(n) { return Math.round(n * 10) / 10; }
  /** amount is in millions of USD */
  UD.money = function (m) {
    if (m >= 1000) return '$' + r1(m / 1000) + 'B';
    if (m >= 1) return '$' + r1(m) + 'M';
    return '$' + Math.round(m * 1000) + 'K';
  };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function parts(iso) { var p = iso.split('-'); return { y: +p[0], m: +p[1] - 1, d: +p[2] }; }
  UD.date = function (iso) { var p = parts(iso); return MON[p.m] + ' ' + p.d + ', ' + p.y; };
  UD.month = function (iso) { var p = parts(iso); return MONTH[p.m] + ' ' + p.y; };
  /** "Dec 8" for rounds in the dataset's current year, "Aug 2024" for older ones. */
  UD.shortDate = function (iso) {
    var p = parts(iso);
    return p.y === parts(RAW.updated).y ? MON[p.m] + ' ' + p.d : MON[p.m] + ' ' + p.y;
  };
  UD.daysBetween = function (a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000); };
  UD.plural = function (n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); };
  UD.list = function (items) { return items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1]; };
  UD.qs = function () { return new URLSearchParams(window.location.search); };
  /** Keep filters in the address bar. Silently skipped where browsers forbid it (some file:// setups). */
  UD.setQS = function (params) {
    var sp = new URLSearchParams();
    Object.keys(params).forEach(function (k) { if (params[k]) sp.set(k, params[k]); });
    var q = sp.toString();
    try { history.replaceState(history.state, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash); } catch (e) { /* ignore */ }
  };
  UD.inkFor = function (hex) {
    var n = parseInt(hex.slice(1), 16);
    var lum = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
    return lum > 0.62 ? '#1E1E1E' : '#FFFFFF';
  };
  UD.initials = function (name) {
    return name.replace(/&/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase();
  };
  UD.debounce = function (fn, ms) {
    var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); };
  };
  UD.words = function (q) { return String(q || '').toLowerCase().split(/\s+/).filter(Boolean); };
  UD.textMatch = function (hay, q) { var w = UD.words(q); return !w.length || w.every(function (x) { return hay.indexOf(x) > -1; }); };

  /* ------------------------------------------------------------------
   * Data: indexes and derived fields
   * ------------------------------------------------------------------ */
  var WORKPLACE_LABEL = { 'On-site': 'Onsite', Hybrid: 'Hybrid', Remote: 'Remote' };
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
    var jobs = (s.jobs || []).map(function (j) { return { title: j[0], dept: j[1], location: j[2], workplace: j[3] }; });
    var wp = {};
    jobs.forEach(function (j) { wp[j.workplace] = (wp[j.workplace] || 0) + 1; });
    var workplace = Object.keys(wp).sort(function (a, b) { return wp[b] - wp[a]; })[0] || '';
    var ind = UD.industryBySlug[s.industry];
    var out = Object.assign({}, s, {
      idx: idx,
      rounds: rounds,
      latest: latest,
      stage: latest.stage,
      raised: rounds.reduce(function (n, r) { return n + r.amount; }, 0),
      lastDate: latest.date,
      investorSlugs: invs,
      citySlug: UD.slugify(s.city),
      country: RAW.cities[s.city] || '',
      industryObj: ind,
      workplace: workplace,
      workplaceLabel: WORKPLACE_LABEL[workplace] || '',
      founders: (s.founders || []).map(function (f) { return { name: f[0], role: f[1] }; }),
      jobs: jobs
    });
    out.haystack = [s.name, s.tagline, s.about, s.city, out.country, ind ? ind.name : '', (s.tags || []).join(' '), latest.stage,
      out.founders.map(function (f) { return f.name; }).join(' '),
      invs.map(function (v) { return UD.investorBySlug[v] ? UD.investorBySlug[v].name : ''; }).join(' ')].join(' ').toLowerCase();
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
  UD.allRounds.sort(function (a, b) { return a.round.date < b.round.date ? 1 : a.round.date > b.round.date ? -1 : b.round.amount - a.round.amount; });

  UD.allJobs = [];
  UD.startups.forEach(function (s) { s.jobs.forEach(function (j) { UD.allJobs.push(Object.assign({ startup: s }, j)); }); });

  UD.totals = {
    startups: UD.startups.length,
    investors: UD.investors.length,
    jobs: UD.allJobs.length,
    rounds: UD.allRounds.length,
    raised: UD.allRounds.reduce(function (n, x) { return n + x.round.amount; }, 0)
  };

  UD.byRecent = function (a, b) { return a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : b.latest.amount - a.latest.amount; };

  /* ------------------------------------------------------------------
   * Icons — simple rounded stroke icons drawn for this project
   * ------------------------------------------------------------------ */
  var ICONS = {
    filter: '<path d="M4 6.5h16M7 12h10M10 17.5h4"/>',
    close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 3.5 5.4 3.5 8.5s-1 5.9-3.5 8.5c-2.5-2.6-3.5-5.4-3.5-8.5s1-5.9 3.5-8.5z"/>',
    external: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="3"/><path d="M15.5 8.5V6A2.5 2.5 0 0 0 13 3.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>'
  };
  UD.icon = function (name, cls) {
    return '<svg class="' + (cls || 'icon') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  };

  /* ------------------------------------------------------------------
   * Company icons — a soft geometric glyph chosen from the company slug
   * ------------------------------------------------------------------ */
  var GLYPHS = [
    '<circle cx="12" cy="12" r="7.5"/>',
    '<path d="M12 4.2c.9 0 1.5.5 2 1.3l6.2 11c.9 1.6-.1 3.3-2 3.3H5.8c-1.9 0-2.9-1.7-2-3.3l6.2-11c.5-.8 1.1-1.3 2-1.3z"/>',
    '<rect x="5" y="5" width="14" height="14" rx="4" transform="rotate(45 12 12)"/>',
    '<rect x="3" y="4" width="18" height="4.2" rx="2.1"/><rect x="3" y="10" width="13" height="4.2" rx="2.1"/><rect x="3" y="16" width="7.5" height="4.2" rx="2.1"/>',
    '<path fill-rule="evenodd" d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/>',
    '<circle cx="8.5" cy="12" r="6"/><circle cx="15.5" cy="12" r="6" opacity=".55"/>',
    '<rect x="9.5" y="3" width="5" height="18" rx="2.5"/><rect x="3" y="9.5" width="18" height="5" rx="2.5"/>',
    '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2.5"/><rect x="13" y="13" width="7.5" height="7.5" rx="2.5"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2.5" opacity=".55"/>',
    '<path d="M2.5 14.5c3.2-6 6.3-6 9.5 0s6.3 6 9.5 0V19a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2z"/>',
    '<path d="M12 3a9 9 0 0 1 0 18z"/><path d="M12 3a9 9 0 0 0 0 18z" opacity=".5"/>',
    '<path d="M4 19V11a8 8 0 0 1 16 0v8a2 2 0 0 1-2 2h-1.2a2 2 0 0 1-2-2v-7.6a2.8 2.8 0 0 0-5.6 0V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
    '<circle cx="12" cy="7.5" r="4.5"/><circle cx="7" cy="16" r="4.5" opacity=".7"/><circle cx="17" cy="16" r="4.5" opacity=".45"/>'
  ];
  UD.glyph = function (slug) {
    return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + GLYPHS[UD.hash(slug) % GLYPHS.length] + '</svg>';
  };
  UD.logo = function (s, cls) {
    return '<span class="logo' + (cls ? ' ' + cls : '') + '" style="--brand:' + s.color + ';--ink:' + UD.inkFor(s.color) + '" aria-hidden="true">' + UD.glyph(s.slug) + '</span>';
  };
  UD.avatar = function (inv, cls) {
    return '<span class="avatar' + (cls ? ' ' + cls : '') + '" style="--c:' + inv.color + '" aria-hidden="true">' + UD.esc(UD.initials(inv.name)) + '</span>';
  };

  /* ------------------------------------------------------------------
   * Painterly cover art — original SVG scenes generated per company.
   * Landscapes, rolling hills, seas, cloudy skies, colour fields and
   * soft colour blooms, each with brushy edges and a little grain.
   * A startup can override this with its own image via `image` in data.js.
   * ------------------------------------------------------------------ */
  var PALETTES = [
    { sky: ['#F6B8AE', '#FCE6D6'], sun: '#FFF6EA', l: ['#EBA7AC', '#CB7F95', '#93587E', '#5E3E68'] }, // dawn rose
    { sky: ['#9483CF', '#F4BCA9'], sun: '#FFE6C9', l: ['#B794BF', '#8167A6', '#584A82', '#352F57'] }, // lavender dusk
    { sky: ['#A6D3F2', '#EAF5FB'], sun: '#FFFBEA', l: ['#A3C7DD', '#6F9DBB', '#467593', '#2C4F67'] }, // alpine morning
    { sky: ['#F3AE68', '#FCE2B6'], sun: '#FFF4D8', l: ['#E59D5E', '#C67340', '#954C2D', '#603224'] }, // desert gold
    { sky: ['#BDE7DC', '#F2FBF7'], sun: '#FFFDF1', l: ['#97D3BF', '#62B097', '#3E8C74', '#276251'] }, // mint valley
    { sky: ['#FF9D8D', '#FFD7AA'], sun: '#FFF2DC', l: ['#70ABCC', '#4382AB', '#2D5E88', '#1D3D5F'] }, // coral sea
    { sky: ['#21405D', '#4A7B8E'], sun: '#F4F0E2', l: ['#356676', '#28525F', '#1B3D4A', '#122B36'] }, // night teal
    { sky: ['#FFD3BC', '#FFF1E7'], sun: '#FFFAF3', l: ['#FFB48C', '#F38D6C', '#D96750', '#A84841'] }, // peach field
    { sky: ['#CDE2D4', '#EFF6F0'], sun: '#FBFDF8', l: ['#A7C9B2', '#7AA78B', '#518166', '#325845'] }, // forest mist
    { sky: ['#EE6A9A', '#FFBA8E'], sun: '#FFF2D8', l: ['#C65C7E', '#924270', '#632E5E', '#3E2347'] }, // magenta sunset
    { sky: ['#C9DEFF', '#F2F7FF'], sun: '#FDFEFF', l: ['#B5CEF1', '#87AADC', '#5C81C0', '#3E5C98'] }, // ice blue
    { sky: ['#FFCC6E', '#FFEBBB'], sun: '#FFF8E2', l: ['#F2A25A', '#6A9A86', '#466F64', '#2A4B47'] }  // golden hour
  ];
  var W = 760, H = 400;
  function lum(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  }

  function smooth(pts) {
    var d = 'M' + r1(pts[0][0]) + ' ' + r1(pts[0][1]);
    for (var i = 1; i < pts.length - 1; i++) {
      var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += 'Q' + r1(pts[i][0]) + ' ' + r1(pts[i][1]) + ' ' + r1(mx) + ' ' + r1(my);
    }
    var last = pts[pts.length - 1];
    return d + 'L' + r1(last[0]) + ' ' + r1(last[1]);
  }
  function closeDown(d) { return d + 'L' + (W + 60) + ' ' + (H + 60) + 'L-60 ' + (H + 60) + 'Z'; }
  function ridge(R, base, amp, peaks) {
    var pts = [[-60, base - amp * 0.2 * R()]];
    var step = (W + 120) / peaks;
    for (var i = 0; i <= peaks * 2; i++) {
      var x = -60 + (i * step) / 2 + (R() - 0.5) * step * 0.3;
      var y = i % 2 ? base - amp * (0.45 + 0.55 * R()) : base - amp * 0.18 * R();
      pts.push([x, y]);
    }
    pts.push([W + 60, base - amp * 0.2 * R()]);
    return 'M' + pts.map(function (p) { return r1(p[0]) + ' ' + r1(p[1]); }).join('L') + 'L' + (W + 60) + ' ' + (H + 60) + 'L-60 ' + (H + 60) + 'Z';
  }
  function wave(R, base, amp, n) {
    var pts = [];
    var ph = R() * Math.PI * 2, len = (W + 120) / n;
    for (var i = 0; i <= n * 4; i++) {
      var x = -60 + (i * len) / 4;
      pts.push([x, base + Math.sin(ph + (i / 4) * Math.PI) * amp * (0.6 + 0.4 * R())]);
    }
    return closeDown(smooth(pts));
  }
  function defs(seed, P, extra) {
    return '<defs>' +
      '<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.sky[0] + '"/><stop offset="1" stop-color="' + P.sky[1] + '"/></linearGradient>' +
      '<filter id="paint" filterUnits="userSpaceOnUse" x="-80" y="-80" width="' + (W + 160) + '" height="' + (H + 160) + '">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.011 0.028" numOctaves="3" seed="' + (seed % 97) + '"/>' +
      '<feDisplacementMap in="SourceGraphic" scale="18" xChannelSelector="R" yChannelSelector="G"/></filter>' +
      '<filter id="soft" filterUnits="userSpaceOnUse" x="-200" y="-200" width="' + (W + 400) + '" height="' + (H + 400) + '"><feGaussianBlur stdDeviation="26"/></filter>' +
      '<filter id="haze" filterUnits="userSpaceOnUse" x="-300" y="-300" width="' + (W + 600) + '" height="' + (H + 600) + '"><feGaussianBlur stdDeviation="60"/></filter>' +
      '<filter id="cloud" filterUnits="userSpaceOnUse" x="-100" y="-100" width="' + (W + 200) + '" height="' + (H + 200) + '">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="3" seed="' + (seed % 89) + '"/><feDisplacementMap in="SourceGraphic" scale="26"/><feGaussianBlur stdDeviation="5"/></filter>' +
      '<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" seed="' + (seed % 53) + '"/>' +
      '<feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.3  0 0 0 0 0.26  0 0 0 1.1 -0.45"/></filter>' +
      (extra || '') + '</defs>';
  }
  function sunGlow(P, cx, cy, r) {
    return '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r * 2.6) + '" fill="' + P.sun + '" opacity=".55" filter="url(#haze)"/>' +
      '<circle cx="' + r1(cx) + '" cy="' + r1(cy) + '" r="' + r1(r) + '" fill="' + P.sun + '"/>';
  }

  var SCENES = [
    function mountains(P, R) {
      var cx = 140 + R() * 480, cy = 70 + R() * 70, out = '<rect width="' + W + '" height="' + H + '" fill="url(#sky)"/>' + sunGlow(P, cx, cy, 26 + R() * 18);
      for (var k = 0; k < 4; k++) {
        out += '<path d="' + ridge(R, H * (0.55 + k * 0.13), H * (0.34 - k * 0.06), 3 + k * 2) + '" fill="' + P.l[k] + '" filter="url(#paint)"/>';
        if (k < 3) out += '<rect x="-40" y="' + r1(H * (0.52 + k * 0.13)) + '" width="' + (W + 80) + '" height="46" fill="' + P.sky[1] + '" opacity=".28" filter="url(#soft)"/>';
      }
      return out;
    },
    function hills(P, R) {
      var cx = 120 + R() * 520, out = '<rect width="' + W + '" height="' + H + '" fill="url(#sky)"/>' + sunGlow(P, cx, H * (0.36 + R() * 0.1), 44 + R() * 24);
      for (var k = 0; k < 4; k++) out += '<path d="' + wave(R, H * (0.56 + k * 0.12), 18 + R() * 22, 1 + R() * 2.2) + '" fill="' + P.l[k] + '" filter="url(#paint)"/>';
      return out;
    },
    function sea(P, R) {
      var hz = H * (0.56 + R() * 0.06), cx = 180 + R() * 400, rs = 34 + R() * 22, out = '';
      out += '<rect width="' + W + '" height="' + H + '" fill="url(#sky)"/>' + sunGlow(P, cx, hz - rs * 0.35, rs);
      if (R() > 0.35) out += '<path d="' + wave(R, hz - 6, 10, 0.6) + '" fill="' + P.l[2] + '" opacity=".8" filter="url(#paint)" transform="translate(' + (R() > 0.5 ? 260 : -300) + ' 0)"/>';
      out += '<rect x="-40" y="' + r1(hz) + '" width="' + (W + 80) + '" height="' + r1(H - hz + 40) + '" fill="url(#seaG)"/>';
      out += '<g filter="url(#glint)">';
      for (var i = 0; i < 11; i++) {
        var w = (rs * 2.2 - i * 4) * (0.55 + R() * 0.7);
        out += '<rect x="' + r1(cx - w / 2 + (R() - 0.5) * 16) + '" y="' + r1(hz + 8 + i * 13) + '" width="' + r1(Math.max(w, 8)) + '" height="4" rx="2" fill="' + P.sun + '" opacity="' + r1(0.75 - i * 0.06) + '"/>';
      }
      out += '</g>';
      for (var j = 0; j < 7; j++) {
        var y = hz + 30 + R() * (H - hz - 40), x = R() * W;
        out += '<path d="M' + r1(x) + ' ' + r1(y) + 'q22 -7 44 0t44 0" fill="none" stroke="' + P.l[0] + '" stroke-width="3" stroke-linecap="round" opacity=".45"/>';
      }
      return out;
    },
    function colourField(P, R) {
      // Stacked soft-edged blocks of colour on a deeper ground, like a colour-field painting.
      var ground = R() > 0.5 ? P.l[3] : P.l[2];
      // Use the palette's mid-tones: very pale colours read as blank paper, very dark ones as mud.
      var mids = [P.sky[0], P.l[0], P.l[1], P.sky[1]].filter(function (h) { var l = lum(h); return l > 0.32 && l < 0.9; });
      if (mids.length < 2) mids = [P.l[0], P.l[1]];
      var a = Math.floor(R() * mids.length), b = (a + 1 + Math.floor(R() * (mids.length - 1))) % mids.length;
      var c = [mids[a], mids[b]];
      var split = 0.5 + (R() - 0.5) * 0.14, mx = 38, my = 30;
      var out = '<rect width="' + W + '" height="' + H + '" fill="' + ground + '"/>';
      out += '<circle cx="' + r1(W * (0.3 + R() * 0.4)) + '" cy="' + r1(H * 0.45) + '" r="260" fill="' + P.sky[1] + '" opacity=".18" filter="url(#haze)"/>';
      out += '<g filter="url(#block)">';
      out += '<rect x="' + mx + '" y="' + my + '" width="' + (W - mx * 2) + '" height="' + r1(H * split - my - 12) + '" rx="14" fill="' + c[0] + '"/>';
      out += '<rect x="' + mx + '" y="' + r1(H * split + 4) + '" width="' + (W - mx * 2) + '" height="' + r1(H - H * split - my - 4) + '" rx="14" fill="' + c[1] + '"/>';
      out += '</g>';
      out += '<rect x="' + (mx + 40) + '" y="' + r1(H * split - 10) + '" width="' + (W - mx * 2 - 80) + '" height="12" rx="6" fill="' + ground + '" opacity=".35" filter="url(#soft)"/>';
      return out;
    },
    function clouds(P, R) {
      var out = '<rect width="' + W + '" height="' + H + '" fill="url(#sky)"/>' + sunGlow(P, 100 + R() * 560, 60 + R() * 90, 22 + R() * 16);
      for (var c = 0; c < 6; c++) {
        var cx = R() * W, cy = 60 + R() * (H * 0.62), s = 0.6 + R() * 0.9;
        out += '<g filter="url(#cloud)" opacity="' + r1(0.65 + R() * 0.3) + '">';
        for (var e = 0; e < 5; e++) {
          out += '<ellipse cx="' + r1(cx + (e - 2) * 34 * s + (R() - 0.5) * 20) + '" cy="' + r1(cy + (R() - 0.5) * 18 * s) + '" rx="' + r1((40 + R() * 30) * s) + '" ry="' + r1((20 + R() * 16) * s) + '" fill="' + (e % 2 ? P.sun : P.sky[1]) + '"/>';
        }
        out += '</g>';
      }
      out += '<path d="' + wave(R, H * 0.9, 12, 1.5) + '" fill="' + P.l[1] + '" filter="url(#paint)"/>';
      out += '<path d="' + wave(R, H * 0.96, 8, 2) + '" fill="' + P.l[2] + '" filter="url(#paint)"/>';
      return out;
    },
    function lake(P, R) {
      // Mountains above a still lake that mirrors them.
      var hz = H * (0.6 + R() * 0.05), cx = 140 + R() * 480, out = '';
      out += '<rect width="' + W + '" height="' + H + '" fill="url(#sky)"/>' + sunGlow(P, cx, 60 + R() * 60, 22 + R() * 14);
      var far = ridge(R, hz, H * 0.3, 3), near = ridge(R, hz, H * 0.17, 5);
      out += '<path d="' + far + '" fill="' + P.l[1] + '" filter="url(#paint)"/>';
      out += '<path d="' + near + '" fill="' + P.l[2] + '" filter="url(#paint)"/>';
      out += '<rect x="-40" y="' + r1(hz) + '" width="' + (W + 80) + '" height="' + r1(H - hz + 40) + '" fill="url(#lakeG)"/>';
      out += '<clipPath id="water"><rect x="-40" y="' + r1(hz) + '" width="' + (W + 80) + '" height="' + r1(H - hz + 40) + '"/></clipPath>';
      out += '<g clip-path="url(#water)"><g transform="translate(0 ' + r1(hz * 2) + ') scale(1 -1)" opacity=".38" filter="url(#mirror)"><path d="' + far + '" fill="' + P.l[1] + '"/><path d="' + near + '" fill="' + P.l[2] + '"/></g></g>';
      out += '<rect x="-40" y="' + r1(H - 4) + '" width="' + (W + 80) + '" height="60" fill="' + P.l[3] + '" opacity=".15"/>';
      for (var j = 0; j < 6; j++) {
        var y = hz + 14 + R() * (H - hz - 24), x = R() * (W - 120);
        out += '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(60 + R() * 120) + '" height="3" rx="1.5" fill="' + P.sky[1] + '" opacity=".45"/>';
      }
      return out;
    }
  ];

  var coverCache = {};
  UD.cover = function (s) {
    if (s.image) return s.image;
    if (coverCache[s.slug]) return coverCache[s.slug];
    var seed = UD.hash(s.slug);
    var idx = s.idx != null ? s.idx : seed;
    var P = PALETTES[(idx * 5 + Math.floor(idx / 12)) % PALETTES.length];
    var scene = SCENES[(idx + Math.floor(idx / 6)) % SCENES.length];
    var R = UD.rng(seed);
    var sea = '<linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.l[1] + '"/><stop offset="1" stop-color="' + P.l[3] + '"/></linearGradient>' +
      '<linearGradient id="lakeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.sky[1] + '"/><stop offset="1" stop-color="' + P.l[0] + '"/></linearGradient>' +
      '<filter id="mirror" filterUnits="userSpaceOnUse" x="-80" y="-80" width="' + (W + 160) + '" height="' + (H + 400) + '"><feGaussianBlur stdDeviation="2.5 1"/></filter>' +
      '<filter id="block" filterUnits="userSpaceOnUse" x="-80" y="-80" width="' + (W + 160) + '" height="' + (H + 160) + '">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.02 0.05" numOctaves="3" seed="' + (seed % 71) + '"/><feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2.2"/></filter>' +
      '<filter id="glint" filterUnits="userSpaceOnUse" x="-80" y="-80" width="' + (W + 160) + '" height="' + (H + 160) + '"><feGaussianBlur stdDeviation="1.4"/></filter>';
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="xMidYMid slice">' +
      defs(seed, P, sea) + scene(P, R) +
      '<rect width="' + W + '" height="' + H + '" filter="url(#grain)" opacity=".5"/></svg>';
    return (coverCache[s.slug] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
  };

  /* ------------------------------------------------------------------
   * Reusable markup
   * ------------------------------------------------------------------ */
  UD.startupUrl = function (s) { return 'startup.html?s=' + encodeURIComponent(s.slug); };
  UD.investorUrl = function (inv) { return 'investor.html?i=' + encodeURIComponent(inv.slug); };
  UD.metaLine = function (s) {
    return [s.industryObj ? s.industryObj.short : '', s.stage, s.workplaceLabel, 'Based in ' + s.city].filter(Boolean).join(' · ');
  };
  UD.featuredBadge = function (s) { return s.featured ? '<span class="badge"><span aria-hidden="true">★</span> Featured</span>' : ''; };

  UD.card = function (s) {
    var esc = UD.esc;
    return '<article class="card">' +
      '<div class="card-img"><img src="' + UD.cover(s) + '" alt="" loading="lazy" decoding="async" width="760" height="400"></div>' +
      '<div class="card-title"><h3 class="card-name"><a class="card-link" href="' + UD.startupUrl(s) + '">' + esc(s.name) + '</a></h3>' + UD.featuredBadge(s) + '</div>' +
      '<p class="card-desc">' + esc(s.tagline) + '</p>' +
      '<p class="card-meta">' + esc(UD.metaLine(s)) + '</p></article>';
  };

  /* ------------------------------------------------------------------
   * EU-Startups cards: data/eu-startups.txt, written by the Rust backend
   * in backend/ (see README). One "field: value" block per card.
   * ------------------------------------------------------------------ */
  var CARD_FIELDS = ['name', 'description', 'industry', 'stage', 'amount', 'currency', 'city', 'country', 'date', 'image', 'image_source', 'image_bg', 'website', 'link', 'source'];
  /** Startup logos saved by scripts/fetch-logos.mjs. */
  var LOGO_FILE = /^assets\/img\/logos\/[A-Za-z0-9._-]+$/;
  var BRAND = ['#6d4aff', '#0f9d76', '#ff7a1a', '#2563eb', '#db2777', '#0e7490', '#15803d', '#c2410c', '#7c3aed', '#0284c7', '#b45309', '#be123c'];
  /** Parse the cards file: { updated: 'ISO time' or '', cards: [...] }. Cards without a name or link are skipped. */
  UD.parseCards = function (text) {
    var cards = [], updated = '', cur = null;
    function flush() {
      if (cur && cur.name && /^https?:\/\//.test(cur.link || '')) cards.push(cur);
      cur = null;
    }
    String(text || '').split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) { flush(); return; }
      if (/^\s*#/.test(line)) return;
      var i = line.indexOf(':');
      if (i < 1) return;
      var k = line.slice(0, i).trim().toLowerCase(), v = line.slice(i + 1).trim();
      if (k === 'updated' && !cur) { updated = v; return; }
      if (CARD_FIELDS.indexOf(k) < 0) return;
      cur = cur || {};
      cur[k] = v;
    });
    flush();
    return {
      updated: updated,
      cards: cards.map(function (c, i) {
        var n = parseFloat(String(c.amount || '').replace(',', '.'));
        var slug = UD.slugify(c.name) || 'startup-' + i;
        var ind = UD.industryBySlug[c.industry] || null;
        var place = c.city && c.country ? c.city + ', ' + c.country : (c.city || c.country || '');
        return Object.assign({}, c, {
          slug: slug,
          idx: i,
          amount: isFinite(n) && n > 0 ? n : null,
          currency: (c.currency || '').toUpperCase(),
          stage: c.stage || 'Funding round',
          date: /^\d{4}-\d{2}-\d{2}$/.test(c.date || '') ? c.date : '',
          image: /^https?:\/\//.test(c.image || '') || LOGO_FILE.test(c.image || '') ? c.image : '',
          isLogo: LOGO_FILE.test(c.image || ''),
          imageBg: c.image_bg === 'dark' ? 'dark' : 'light',
          website: /^https?:\/\//.test(c.website || '') ? c.website : '',
          industryObj: ind,
          place: place,
          countrySlug: UD.slugify(c.country || ''),
          color: BRAND[UD.hash(slug) % BRAND.length],
          haystack: [c.name, c.description, c.city, c.country, ind ? ind.name : '', c.stage].join(' ').toLowerCase()
        });
      })
    };
  };

  var CURRENCY_SIGN = { EUR: '€', GBP: '£', USD: '$' };
  /** Amount in millions of `currency`: "€4.5M", "£30M", "€978K", "€1.2B", "CHF 12M". */
  UD.moneyIn = function (m, currency) {
    var sign = CURRENCY_SIGN[currency];
    var n = m >= 1000 ? r1(m / 1000) + 'B' : m >= 1 ? r1(m) + 'M' : Math.round(m * 1000) + 'K';
    return sign ? sign + n : (currency ? currency + ' ' : '') + n;
  };

  UD.newsMeta = function (c) {
    return [c.industryObj ? c.industryObj.short : '', c.stage, c.amount != null ? UD.moneyIn(c.amount, c.currency) : '', c.place ? 'Based in ' + c.place : '']
      .filter(Boolean).join(' · ');
  };

  /** An Explore card for one EU-Startups story. The card opens the article in a new tab. */
  UD.newsCard = function (c) {
    var esc = UD.esc;
    var credit = 'via ' + (c.source || 'EU-Startups') + (c.date ? ' · ' + UD.shortDate(c.date) : '');
    return '<article class="card">' +
      (c.isLogo
        // The startup's logo: shown whole on a light box, or a dark one for white logos.
        ? '<div class="card-img card-img-logo' + (c.imageBg === 'dark' ? ' is-dark' : '') + '"><img src="' + esc(c.image) + '" alt="' + esc(c.name + ' logo') + '" loading="lazy" decoding="async" width="760" height="400" data-cover-for="' + esc(c.slug) + '"></div>'
        : '<div class="card-img"><img src="' + esc(c.image || UD.cover(c)) + '" alt="" loading="lazy" decoding="async" width="760" height="400" data-cover-for="' + esc(c.slug) + '"></div>') +
      '<div class="card-title"><h3 class="card-name"><a class="card-link" href="' + esc(c.link) + '" target="_blank" rel="noopener">' + esc(c.name) +
      '<span class="sr-only"> (opens the EU-Startups article in a new tab)</span></a></h3></div>' +
      '<p class="card-desc">' + esc(c.description) + '</p>' +
      '<p class="card-meta">' + esc(UD.newsMeta(c)) + '</p>' +
      '<p class="card-source">' + esc(credit) + '</p></article>';
  };

  /** A ticker pill for one EU-Startups story (for UD.ticker's `pill` argument). */
  UD.newsPill = function (c, hidden) {
    var label = c.amount != null ? UD.moneyIn(c.amount, c.currency) + (c.stage !== 'Funding round' ? ' ' + c.stage : '') : c.stage;
    return '<a class="fpill" href="' + UD.esc(c.link) + '" target="_blank" rel="noopener"' + (hidden ? ' tabindex="-1"' : '') + '>' + UD.logo(c) +
      '<span>' + UD.esc(c.name) + ' <span class="dot">·</span> ' + UD.esc(label) + (c.date ? ' <span class="dot">·</span> ' + UD.shortDate(c.date) : '') + '</span></a>';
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

  /** Three rows of funding pills that loop forever (rows 1 and 3 left, row 2 right). `customPill(item, hidden)` is optional. */
  UD.ticker = function (items, customPill) {
    var rows = 3;
    var per = Math.ceil(items.length / rows);
    function pill(x, hidden) {
      if (customPill) return customPill(x, hidden);
      var s = x.startup, r = x.round;
      return '<a class="fpill" href="' + UD.startupUrl(s) + '"' + (hidden ? ' tabindex="-1"' : '') + '>' + UD.logo(s) +
        '<span>' + UD.esc(s.name) + ' <span class="dot">·</span> ' + UD.money(r.amount) + ' ' + UD.esc(r.stage) + ' <span class="dot">·</span> ' + UD.shortDate(r.date) + '</span></a>';
    }
    var html = '<section class="ticker" aria-label="Recent funding rounds">';
    for (var i = 0; i < rows; i++) {
      var chunk = items.slice(i * per, (i + 1) * per);
      if (!chunk.length) continue;
      while (chunk.length < 12) chunk = chunk.concat(chunk); // keep each row wider than the screen
      html += '<div class="ticker-row' + (i % 2 ? ' reverse' : '') + '">' +
        '<div class="ticker-track"><div class="ticker-group">' + chunk.map(function (x) { return pill(x, false); }).join('') + '</div>' +
        '<div class="ticker-group" aria-hidden="true">' + chunk.map(function (x) { return pill(x, true); }).join('') + '</div></div></div>';
    }
    return html + '</section>';
  };

  /**
   * Give every ticker row the same speed: each loop moves the row by the width of
   * one set of pills, so duration (s) = that width (px) ÷ speed (px per second).
   * Measured again once the font has loaded, because that changes the width.
   */
  UD.paceTicker = function (root, pxPerSecond) {
    var speed = pxPerSecond || 20;
    function pace() {
      Array.prototype.forEach.call(root.querySelectorAll('.ticker-row'), function (row) {
        var width = row.querySelector('.ticker-group').getBoundingClientRect().width;
        if (width) row.style.setProperty('--loop', (width / speed).toFixed(2) + 's');
      });
    }
    pace();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(pace);
  };

  /*
   * Keyboard: a pill reached with Tab is brought into view by moving its
   * row's own scroll animation (the row is paused while it holds focus),
   * so the row carries on from there, without a jump, when focus leaves.
   * The browser's own scroll-into-view would shift the row sideways for good.
   * With reduced motion the rows don't move and scroll normally instead.
   */
  function rowAnimation(row) {
    var track = row && row.querySelector('.ticker-track');
    var anim = track && track.getAnimations ? track.getAnimations()[0] : null;
    return anim && anim.effect && anim.currentTime != null ? { track: track, anim: anim } : null;
  }
  function showPill(pill) {
    var row = pill.closest('.ticker-row');
    var ra = rowAnimation(row);
    if (!ra) return;
    row.scrollLeft = 0;
    var rr = row.getBoundingClientRect(), pr = pill.getBoundingClientRect();
    var edge = Math.min(120, rr.width / 8); // keep clear of the faded edges
    if (pr.left >= rr.left + edge && pr.right <= rr.right - edge) return;
    var cs = getComputedStyle(ra.track);
    var shift = cs.transform && cs.transform !== 'none' ? new DOMMatrix(cs.transform).m41 : 0;
    var tr = ra.track.getBoundingClientRect();
    var group = ra.track.firstElementChild.getBoundingClientRect().width; // the loop moves one group
    var x0 = pr.left - tr.left;                                           // pill inside the track
    var want = rr.left + rr.width / 2 - pr.width / 2 - x0 - (tr.left - shift);
    want = Math.max(-group, Math.min(0, want));
    var p = -want / group;                                                // 0…1 through the loop
    var d = ra.anim.effect.getComputedTiming().duration;
    var lap = Math.floor(ra.anim.currentTime / d);
    var into = cs.animationDirection === 'reverse' ? 1 - p : p;
    ra.anim.currentTime = (lap + Math.min(into, 0.999999)) * d;  // stay inside this lap (its end is the next lap's start)
  }
  document.addEventListener('focusin', function (e) {
    var pill = e.target.closest && e.target.closest('.ticker .fpill');
    if (!pill) return;
    var keyboard = true;
    try { keyboard = pill.matches(':focus-visible'); } catch (err) { /* older browsers */ }
    if (keyboard) showPill(pill);
  });
  document.addEventListener('scroll', function (e) {
    var row = e.target;
    if (!row.classList || !row.classList.contains('ticker-row') || !row.scrollLeft || !rowAnimation(row)) return;
    row.scrollLeft = 0;
    if (row.contains(document.activeElement)) showPill(document.activeElement);
  }, true);
  // A clicked pill stays under the cursor: all rows stop as soon as the page change (Bloom) starts.
  document.addEventListener('bloomstart', function (e) {
    var from = e.detail && e.detail.source;
    var ticker = from && from.closest ? from.closest('.ticker') : null;
    if (ticker) ticker.classList.add('ticker-frozen');
  });
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return; // back on a page kept by the browser: let the rows move again
    Array.prototype.forEach.call(document.querySelectorAll('.ticker-frozen'), function (t) { t.classList.remove('ticker-frozen'); });
  });

  /* ------------------------------------------------------------------
   * Filter sheet: floating "Filter" pill + a soft rounded dialog.
   * cfg = { id, title, noun:[one, many], search, groups:[{key,label,options:[{value,label}]}],
   *         items, test(item, state), state, onChange(state) }
   * ------------------------------------------------------------------ */
  UD.filterSheet = function (cfg) {
    var esc = UD.esc;
    var state = cfg.state;
    var keys = cfg.groups.map(function (g) { return g.key; });
    var id = cfg.id || 'filters';

    document.body.insertAdjacentHTML('beforeend',
      '<button class="fab" type="button" id="' + id + '-fab" aria-haspopup="dialog" aria-controls="' + id + '">' + UD.icon('filter') + 'Filter<span class="fab-count" hidden></span></button>' +
      '<dialog class="sheet" id="' + id + '" aria-labelledby="' + id + '-title">' +
      '<div class="sheet-head"><h2 id="' + id + '-title">' + esc(cfg.title) + '</h2><button class="icon-btn" type="button" data-close aria-label="Close filters">' + UD.icon('close') + '</button></div>' +
      '<div class="sheet-body">' +
      (cfg.search ? '<div class="search-field">' + UD.icon('search') + '<label class="sr-only" for="' + id + '-q">Search</label><input class="input" id="' + id + '-q" type="search" placeholder="' + esc(cfg.search) + '" autocomplete="off"></div>' : '') +
      '<div data-groups style="display:grid;gap:22px"></div></div>' +
      '<div class="sheet-foot"><button class="text-btn" type="button" data-clear>Clear all</button><button class="btn btn-primary" type="button" data-close data-apply></button></div></dialog>');

    var fab = document.getElementById(id + '-fab');
    var dlg = document.getElementById(id);
    var q = document.getElementById(id + '-q');
    var groupsEl = dlg.querySelector('[data-groups]');

    function count(st) { return cfg.items.filter(function (it) { return cfg.test(it, st); }).length; }
    function activeCount() { return keys.filter(function (k) { return state[k]; }).length + (state.q ? 1 : 0); }

    function render() {
      groupsEl.innerHTML = cfg.groups.map(function (g) {
        return '<div><div class="group-label" id="' + id + '-' + g.key + '">' + esc(g.label) + '</div><div class="chips" role="group" aria-labelledby="' + id + '-' + g.key + '">' +
          g.options.map(function (o) {
            var on = state[g.key] === o.value;
            var probe = Object.assign({}, state); probe[g.key] = o.value;
            var n = count(probe);
            return '<button class="chip" type="button" data-key="' + g.key + '" data-value="' + esc(o.value) + '" aria-pressed="' + on + '"' + (!n && !on ? ' disabled' : '') + '>' +
              esc(o.label) + ' <span class="n">' + n + '</span></button>';
          }).join('') + '</div></div>';
      }).join('');
      var n = count(state);
      dlg.querySelector('[data-apply]').textContent = 'Show ' + UD.plural(n, cfg.noun[0], cfg.noun[1]);
      var a = activeCount();
      var badge = fab.querySelector('.fab-count');
      badge.hidden = !a;
      badge.textContent = a;
      fab.setAttribute('aria-label', a ? 'Filter, ' + a + ' active' : 'Filter');
    }

    function changed() { render(); cfg.onChange(state); }

    fab.addEventListener('click', function () { render(); dlg.showModal(); });
    // Escape always closes the sheet (a search box would otherwise swallow it to clear its text).
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); dlg.close(); }
    });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) { dlg.close(); return; }
      if (e.target.closest('[data-close]')) { dlg.close(); return; }
      if (e.target.closest('[data-clear]')) { keys.forEach(function (k) { state[k] = ''; }); state.q = ''; if (q) q.value = ''; changed(); return; }
      var chip = e.target.closest('.chip');
      if (chip && !chip.disabled) {
        var k = chip.getAttribute('data-key'), v = chip.getAttribute('data-value');
        state[k] = state[k] === v ? '' : v;
        changed();
      }
    });
    if (q) {
      q.value = state.q || '';
      q.addEventListener('input', UD.debounce(function () { state.q = q.value.trim(); changed(); }, 140));
    }
    render();
    return {
      open: function () { render(); dlg.showModal(); },
      clear: function () { keys.forEach(function (k) { state[k] = ''; }); state.q = ''; if (q) q.value = ''; changed(); },
      clearKey: function (k) { state[k] = ''; if (k === 'q' && q) q.value = ''; changed(); },
      active: activeCount,
      render: render
    };
  };

  /** "Showing 5 of 40 startups · Clear filters" — only shown while filters are active. */
  UD.resultLine = function (el, shown, total, noun, sheet) {
    if (!sheet.active()) { el.innerHTML = ''; return; }
    el.innerHTML = '<span>Showing ' + shown + ' of ' + UD.plural(total, noun[0], noun[1]) + '</span><button class="text-btn" type="button" data-clear-filters>Clear filters</button>';
    el.querySelector('[data-clear-filters]').onclick = function () { sheet.clear(); };
  };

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
  // The logo: a single-colour line mark (master copy: assets/img/logo.svg). Its stroke follows
  // the CSS color property (--text, set in styles.css); size it by height and the width follows.
  var LOGO = '<svg class="logo-mark" viewBox="277 158 470 708" fill="none" aria-hidden="true">' +
    '<path d="M680 437 V375 A185 185 0 0 0 310 375 V510 H511 V730 A103 103 0 1 0 612 627 H297" ' +
    'stroke="currentColor" stroke-width="26" stroke-linecap="butt" stroke-linejoin="miter"/></svg>';
  UD.logoMark = LOGO;

  var NAV = [['index.html', 'Explore', 'explore'], ['jobs.html', 'Jobs', 'jobs'], ['news.html', 'News', 'news']];
  UD.nav = NAV; // the page transition (bloom.js) reads the tabs from here

  function headerHTML(active) {
    return '<a class="skip-link" href="#main">Skip to content</a>' +
      '<header class="site-header wrap">' +
      '<a class="logo-link" href="index.html" aria-label="UptoDate home">' + LOGO + '</a>' +
      '<nav class="seg" aria-label="Main">' + NAV.map(function (n) {
        return '<a href="' + n[0] + '"' + (n[2] === active ? ' aria-current="page"' : '') + '>' + n[1] + '</a>';
      }).join('') + '</nav>' +
      '<div class="header-cta"><button class="btn btn-primary" type="button" data-join>Join for free</button></div>' +
      '</header>';
  }

  function footerHTML() {
    return '<footer class="site-footer">' +
      '<a class="footer-brand" href="index.html">' + LOGO + 'UptoDate</a>' +
      '<p class="footer-tag">A calm, hand-picked gallery of young companies that have just raised, the people backing them and the roles they are hiring for.</p>' +
      '<nav class="footer-links" aria-label="Footer">' +
      '<a href="index.html">Explore</a><a href="jobs.html">Jobs</a><a href="news.html">News</a><a href="investors.html">Investors</a>' +
      '<a href="submit.html">Submit a startup</a><a href="about.html">About &amp; credits</a></nav>' +
      '<p class="footer-note"><span class="note-demo">Every company, person and figure on this site is fictional demo data.</span>' +
      '<span class="note-cards">Explore shows startups from EU-Startups’ funding news, credited and linked on each card; the other pages use fictional demo data.</span> Concept inspired by ' +
      '<a href="https://startups.gallery/" target="_blank" rel="noopener">startups.gallery</a>; not affiliated. © ' + new Date().getFullYear() + ' UptoDate.</p>' +
      '</footer>';
  }

  function joinHTML() {
    return '<dialog class="sheet center" id="join" aria-labelledby="join-title">' +
      '<div class="sheet-head"><h2 id="join-title">Join UptoDate</h2><button class="icon-btn" type="button" data-close aria-label="Close">' + UD.icon('close') + '</button></div>' +
      '<form class="sheet-body" id="join-form" novalidate>' +
      '<p class="secondary">A short weekly note with the newest companies in the gallery and the roles they are hiring for. Free, and easy to leave.</p>' +
      '<div class="field"><label for="join-email">Email address</label><input class="input" id="join-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" required autofocus>' +
      '<p class="field-error" id="join-error" role="alert"></p></div></form>' +
      '<div class="sheet-foot"><span class="muted" style="font-size:14px">Demo only: nothing is sent or stored.</span>' +
      '<button class="btn btn-primary" type="submit" form="join-form">Join for free</button></div></dialog>';
  }

  /* ------------------------------------------------------------------
   * Global behaviour
   * ------------------------------------------------------------------ */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-join]')) {
      var d = document.getElementById('join');
      if (d && !d.open) { d.showModal(); }
      return;
    }
    var cp = e.target.closest('[data-copy]');
    if (cp) {
      UD.copy(cp.getAttribute('data-copy') || window.location.href).then(
        function () { UD.toast(cp.getAttribute('data-copied') || 'Link copied'); },
        function () { UD.toast('Could not copy. Select the text and copy it manually.'); });
    }
  });

  UD.setTitle = function (t) { document.title = t ? t + ' · UptoDate' : 'UptoDate'; };

  (function mount() {
    var main = document.getElementById('main');
    if (!main) return;
    // App icons (manifest.json). Only when served: a page opened from disk cannot read a manifest.
    if (/^https?:$/.test(location.protocol) && !document.querySelector('link[rel="manifest"]')) {
      var manifest = document.createElement('link');
      manifest.rel = 'manifest';
      manifest.href = 'manifest.json';
      document.head.appendChild(manifest);
    }
    main.insertAdjacentHTML('beforebegin', headerHTML(document.body.getAttribute('data-page')));
    main.insertAdjacentHTML('afterend', footerHTML());
    document.body.insertAdjacentHTML('beforeend', joinHTML());

    var join = document.getElementById('join');
    join.addEventListener('click', function (e) {
      if (e.target === join || e.target.closest('[data-close]')) join.close();
    });
    document.getElementById('join-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var input = document.getElementById('join-email');
      var err = document.getElementById('join-error');
      var ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
      input.setAttribute('aria-invalid', String(!ok));
      if (!ok) { err.textContent = 'Please enter a valid email address.'; input.focus(); return; }
      // Demo only: the address is not sent or stored anywhere. See README → "Making the demo features real".
      err.textContent = '';
      this.innerHTML = '<p style="font-size:18px;font-weight:700">Thanks, you’re on the list.</p><p class="secondary">This is a demo build, so nothing was actually sent or saved.</p>';
      join.querySelector('[type=submit]').outerHTML = '<button class="btn" type="button" data-close>Close</button>';
    });
  })();
})();
