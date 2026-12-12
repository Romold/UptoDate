/*
 * UptoDate — "Bloom" page transition
 * The nav tabs, the startup cards and the funding pills open their page
 * without a full reload: the new page is fetched, its <main> is swapped in
 * under a soft overlay that shows the logo, and the address bar is updated
 * with the History API, so the header never disappears and back/forward
 * play the same transition (and return to where you were on the page).
 * Every one of them goes through the single bloom() function below; a link
 * opts in with a data-bloom attribute. Only transform and opacity are
 * animated (Web Animations API). Classic script with no dependencies; it
 * runs after core.js and before the page script.
 *
 * All timing values (durations, delays, scale, rotation, logo size) live in
 * BLOOM below. Times are in milliseconds, counted from the moment the
 * transition starts unless noted otherwise. The matching styles are in
 * assets/css/styles.css under "page transition Bloom".
 */
(function () {
  'use strict';

  var BLOOM = {
    // Step 1: the white highlight slides to the clicked tab
    navSlide: 200,
    // Step 2: the overlay (page background colour) fades in below the header
    coverIn: 250,
    // Step 3: the logo appears in the middle of the screen
    logoDelay: 150,          // starts this long after the click
    logoIn: 300,             // fade + scale + rotate in
    logoSize: 72,            // px
    logoFromScale: 0.85,     // starts at this scale...
    logoFromTurn: -12,       // ...and this rotation in degrees, then settles to 1 and 0
    breatheScale: 1.04,      // gentle pulse while the next page loads (1 → 1.04 → 1)
    breathePeriod: 1200,     // one full pulse
    // Step 4: the logo stays on screen at least this long (counted from when it starts to appear)
    logoMinVisible: 350,
    // Step 5: reveal the new page
    logoOut: 200,            // logo fades out...
    logoOutScale: 1.08,      // ...while scaling up to this
    coverOutDelay: 100,      // overlay starts fading this long after the logo starts leaving
    coverOut: 250,           // overlay fade-out
    riseDelay: 50,           // new content starts rising this long after the logo starts leaving
    rise: 300,               // new content rise + fade-in
    riseFrom: 8,             // px below its resting place
    // prefers-reduced-motion: no slide, no logo, no scaling or rotation
    reducedFade: 150,        // overlay in, swap, overlay out
    // easing curves
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    logoEase: 'cubic-bezier(0.22, 1, 0.36, 1)',
    breatheEase: 'ease-in-out'
  };

  var UD = window.UD || {};
  var FLAG = 'uptodate:bloom';            // sessionStorage hand-over for the file:// fallback
  var TAB_PAGES = { index: 'explore', jobs: 'jobs', news: 'news' };          // file → tab, for the nav links
  var TAB_OF_PAGE = { index: 'explore', startup: 'explore', jobs: 'jobs', news: 'news' }; // file → highlighted tab
  var TAB_FILE = { explore: 'index', jobs: 'jobs', news: 'news' };           // tab → file

  var animates = typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
  var canSwap = animates && typeof window.fetch === 'function' && typeof DOMParser === 'function' &&
    !!(window.history && history.pushState) && location.protocol !== 'file:';
  var canFallback = animates;                     // overlay + logo around a normal page load

  var busy = false;          // a transition is running: extra clicks are ignored
  var pendingPop = false;    // back/forward pressed while busy
  var pushed = false;        // this document has added history entries
  var rendered = keyOf(location.href);   // the page (and ?query) currently shown
  var htmlCache = {};
  var codeCache = {};
  var warmed = {};
  // Scroll position of each history entry, so back/forward land where you were.
  // Entries carry a bloomId in history.state; positions are kept here by id.
  var positions = {};
  var entryId = null;

  // Listeners and <body> nodes created by the current page script (the
  // filter button, the filter sheet, click handlers), removed on swap.
  var nativeAdd = EventTarget.prototype.addEventListener;
  var scope = { listeners: [], nodes: [], script: null };
  var capturing = null;

  /* ------------------------------------------------------------------
   * Small helpers
   * ------------------------------------------------------------------ */
  function wait(ms) { return new Promise(function (r) { setTimeout(r, Math.max(0, ms)); }); }
  function frames() {
    // two frames so the swapped-in page has painted before the reveal starts
    return new Promise(function (r) {
      var done = false;
      function fin() { if (!done) { done = true; r(); } }
      requestAnimationFrame(function () { requestAnimationFrame(fin); });
      setTimeout(fin, 120); // background tabs do not run animation frames
    });
  }
  function finished(anim) {
    return new Promise(function (r) {
      var t = (anim.effect && anim.effect.getComputedTiming) ? anim.effect.getComputedTiming().endTime : 0;
      var done = false;
      function fin() { if (!done) { done = true; r(); } }
      anim.addEventListener('finish', fin);
      anim.addEventListener('cancel', fin);
      setTimeout(fin, (isFinite(t) ? t : 0) + 400);
    });
  }
  function reducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  /** "jobs" for /jobs.html, /jobs or /site/jobs.html; "index" for / and /index.html */
  function fileOf(href) {
    var path = new URL(href, location.href).pathname;
    var last = path.slice(path.lastIndexOf('/') + 1).replace(/\.html?$/i, '');
    return last || 'index';
  }
  /** Which page is shown, ignoring ?filters and #hash: the folder plus the file name. */
  function pageOf(href) {
    var path = new URL(href, location.href).pathname;
    return path.slice(0, path.lastIndexOf('/') + 1) + fileOf(href);
  }
  /** The page plus its ?query (startup.html?s=a and ?s=b are different pages), ignoring #hash. */
  function keyOf(href) { return pageOf(href) + new URL(href, location.href).search; }
  function tabLink(key) {
    return TAB_FILE[key] ? document.querySelector('.seg a[href="' + TAB_FILE[key] + '.html"]') : null;
  }
  function currentTab() { return document.querySelector('.seg a[aria-current="page"]'); }
  function setActive(link) {
    Array.prototype.forEach.call(document.querySelectorAll('.seg a'), function (a) {
      if (a === link) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  function scrollToY(y) {
    try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); }
  }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  /** Put the entry id back on the current history entry (a page script may have replaced its state). */
  function stamp(id) {
    try { history.replaceState(Object.assign({}, history.state, { bloomId: id }), ''); } catch (e) { /* ignore */ }
    return id;
  }
  function headerBottom() {
    var h = document.querySelector('.site-header');
    return h ? Math.max(0, h.getBoundingClientRect().bottom) : 0;
  }

  /* ------------------------------------------------------------------
   * Page scope: track what a page script adds so it can be undone
   * ------------------------------------------------------------------ */
  function startCapture() {
    var before = Array.prototype.slice.call(document.body ? document.body.children : []);
    capturing = { before: before };
    [document, window].forEach(function (target) {
      target.addEventListener = function (type, fn, opts) {
        scope.listeners.push([target, type, fn, opts]);
        return nativeAdd.call(this, type, fn, opts);
      };
    });
  }
  function stopCapture() {
    if (!capturing) return;
    delete document.addEventListener;
    delete window.addEventListener;
    var before = capturing.before;
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (before.indexOf(el) === -1 && el.tagName !== 'SCRIPT' && el.id !== 'main' &&
          !el.classList.contains('toast') && !/^bloom-/.test(el.className)) {
        scope.nodes.push(el);
      }
    });
    capturing = null;
  }
  function teardown() {
    scope.listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); });
    scope.nodes.forEach(function (el) {
      if (el.open && typeof el.close === 'function') { try { el.close(); } catch (e) { /* ignore */ } }
      if (el.parentNode) el.parentNode.removeChild(el);
    });
    if (scope.script && scope.script.parentNode) scope.script.parentNode.removeChild(scope.script);
    scope = { listeners: [], nodes: [], script: null };
  }

  /* ------------------------------------------------------------------
   * Loading and swapping pages
   * ------------------------------------------------------------------ */
  function get(url, cache) {
    var key = url.split('#')[0].split('?')[0];
    if (!cache[key]) {
      cache[key] = fetch(key, { credentials: 'same-origin' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      });
      cache[key].catch(function () { delete cache[key]; });
    }
    return cache[key];
  }
  function pageScripts(doc) {
    return Array.prototype.filter.call(doc.querySelectorAll('body script[src]'), function (s) {
      return /(^|\/)pages\//.test(s.getAttribute('src'));
    }).map(function (s) { return new URL(s.getAttribute('src'), doc.baseURI).href; });
  }
  /** Resolves with the parsed page and the source of its page script. */
  function load(url) {
    return get(url, htmlCache).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var base = doc.createElement('base');
      base.href = new URL(url, location.href).href;
      doc.head.insertBefore(base, doc.head.firstChild);
      if (!doc.getElementById('main')) throw new Error('No <main> in ' + url);
      var srcs = pageScripts(doc);
      return Promise.all(srcs.map(function (s) { return get(s, codeCache); })).then(function (codes) {
        return { doc: doc, scripts: srcs.map(function (s, i) { return { src: s, code: codes[i] }; }) };
      });
    });
  }
  function swap(page, url) {
    var doc = page.doc;
    teardown();

    var oldMain = document.getElementById('main');
    var newMain = document.adoptNode(doc.getElementById('main'));
    oldMain.parentNode.replaceChild(newMain, oldMain);

    document.title = doc.title;
    var d = doc.querySelector('meta[name="description"]');
    var here = document.querySelector('meta[name="description"]');
    if (d && here) here.setAttribute('content', d.getAttribute('content'));
    var key = doc.body.getAttribute('data-page');
    if (key) document.body.setAttribute('data-page', key); else document.body.removeAttribute('data-page');
    setActive(tabLink(key));
    rendered = keyOf(url);

    // Run the page script, exactly as a fresh load would.
    page.scripts.forEach(function (s) {
      var el = document.createElement('script');
      el.textContent = s.code + '\n//# sourceURL=' + s.src;
      startCapture();
      try { document.body.appendChild(el); } finally { stopCapture(); }
      scope.script = el;
    });
  }

  /* ------------------------------------------------------------------
   * Step 1: the active-tab highlight slides to the new tab
   * ------------------------------------------------------------------ */
  var sliding = null;
  function endSlide(seg) {
    sliding = null;
    seg.classList.add('seg-settling');       // hand over to the tab's own white background without a fade
    seg.classList.remove('seg-sliding');
    void seg.offsetWidth;
    seg.classList.remove('seg-settling');
  }
  function slideTo(link) {
    var seg = document.querySelector('.seg');
    if (!seg) { setActive(link); return; }
    if (sliding) { sliding.anim.cancel(); endSlide(seg); } // a new target while still sliding
    var from = currentTab();
    if (from === link) return;
    if (reducedMotion() || (!from && !link)) { setActive(link); return; }

    seg.classList.add('seg-sliding');
    var segBox = seg.getBoundingClientRect();
    function place(el, box) {
      el.style.left = (box.left - segBox.left - seg.clientLeft + seg.scrollLeft) + 'px';
      el.style.top = (box.top - segBox.top - seg.clientTop + seg.scrollTop) + 'px';
      el.style.width = box.width + 'px';
      el.style.height = box.height + 'px';
    }
    var pill = document.createElement('span');
    pill.className = 'seg-indicator';
    pill.setAttribute('aria-hidden', 'true');
    var a = from && from.getBoundingClientRect();
    var b = link && link.getBoundingClientRect();
    place(pill, b || a);
    seg.insertBefore(pill, seg.firstChild);
    setActive(link);

    var anim;
    if (a && b) {
      var dx = a.left - b.left;
      var sx = a.width / b.width;
      anim = pill.animate([
        { transform: 'translateX(' + dx + 'px) scaleX(' + sx + ')' },
        { transform: 'none' }
      ], { duration: BLOOM.navSlide, easing: BLOOM.easeOut });
    } else {
      // coming from (or going to) a page with no highlighted tab
      anim = pill.animate([{ opacity: b ? 0 : 1 }, { opacity: b ? 1 : 0 }],
        { duration: BLOOM.navSlide, easing: BLOOM.easeOut, fill: 'forwards' });
    }
    var mine = sliding = { anim: anim };
    function done() {
      if (pill.parentNode) pill.parentNode.removeChild(pill);
      if (sliding === mine) endSlide(seg);
    }
    anim.addEventListener('cancel', done);
    finished(anim).then(done);
  }

  /* ------------------------------------------------------------------
   * Steps 2–3: overlay + logo
   * ------------------------------------------------------------------ */
  function cover(opts) {
    var reduce = opts.reduce;
    var el = document.createElement('div');
    el.className = 'bloom-cover';
    el.setAttribute('aria-hidden', 'true');
    el.style.top = headerBottom() + 'px';
    document.body.appendChild(el);

    var c = { el: el, logo: null, mark: null, logoIn: null, breathe: null, reduce: reduce };
    c.shown = opts.instant ? Promise.resolve() :
      finished(el.animate([{ opacity: 0 }, { opacity: 1 }],
        { duration: reduce ? BLOOM.reducedFade : BLOOM.coverIn, easing: reduce ? 'linear' : BLOOM.easeOut }));

    if (!reduce) {
      var logo = document.createElement('div');
      logo.className = 'bloom-logo';
      logo.setAttribute('aria-hidden', 'true');
      logo.innerHTML = '<div class="bloom-mark"><div class="bloom-breathe">' + (UD.logoMark || '') + '</div></div>';
      var svg = logo.querySelector('svg');
      if (svg) { svg.style.width = svg.style.height = BLOOM.logoSize + 'px'; }
      document.body.appendChild(logo);
      c.logo = logo;
      c.mark = logo.firstChild;
      if (!opts.instant) {
        c.logoIn = c.mark.animate([
          { opacity: 0, transform: 'rotate(' + BLOOM.logoFromTurn + 'deg) scale(' + BLOOM.logoFromScale + ')' },
          { opacity: 1, transform: 'none' }
        ], { duration: BLOOM.logoIn, delay: BLOOM.logoDelay, easing: BLOOM.logoEase, fill: 'backwards' });
      }
      c.breathe = c.mark.firstChild.animate([
        { transform: 'scale(1)' },
        { transform: 'scale(' + BLOOM.breatheScale + ')' },
        { transform: 'scale(1)' }
      ], {
        duration: BLOOM.breathePeriod, easing: BLOOM.breatheEase, iterations: Infinity,
        delay: opts.instant ? 0 : BLOOM.logoDelay + BLOOM.logoIn
      });
    }
    return c;
  }
  /** How long since the logo animation really started (its first frame can come late on a busy page). */
  function logoClock(c) {
    var t = c.logoIn && c.logoIn.currentTime;
    return typeof t === 'number' ? t : 0;
  }
  function uncover(c) {
    if (c.el.parentNode) c.el.parentNode.removeChild(c.el);
    if (c.logo && c.logo.parentNode) c.logo.parentNode.removeChild(c.logo);
  }

  /* ------------------------------------------------------------------
   * Step 5: logo out, overlay out, new content rises into place
   * ------------------------------------------------------------------ */
  function reveal(c) {
    var main = document.getElementById('main');
    var anims = [];
    if (c.reduce) {
      anims.push(c.el.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: BLOOM.reducedFade, easing: 'linear', fill: 'forwards' }));
    } else {
      if (c.breathe) c.breathe.pause();
      anims.push(c.mark.animate([
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(' + BLOOM.logoOutScale + ')' }
      ], { duration: BLOOM.logoOut, easing: BLOOM.easeOut, fill: 'forwards' }));
      anims.push(c.el.animate([{ opacity: 1 }, { opacity: 0 }],
        { duration: BLOOM.coverOut, delay: BLOOM.coverOutDelay, easing: BLOOM.easeOut, fill: 'forwards' }));
      if (main) {
        anims.push(main.animate([
          { opacity: 0, transform: 'translateY(' + BLOOM.riseFrom + 'px)' },
          { opacity: 1, transform: 'none' }
        ], { duration: BLOOM.rise, delay: BLOOM.riseDelay, easing: BLOOM.easeOut, fill: 'backwards' }));
      }
    }
    return Promise.all(anims.map(finished)).then(function () { uncover(c); });
  }

  /* ------------------------------------------------------------------
   * THE shared Bloom transition. Nav tabs, startup cards, funding pills
   * and back/forward all call this one function.
   *   bloom(url)                         cards and pills (the nav highlight stays put)
   *   bloom(url, { tab: true })          nav tabs: the highlight slides to the new tab
   *   bloom(url, { tab: true, pop: true }) back/forward: the address bar already changed
   * Returns false, doing nothing, while another transition is running.
   * Also available to other scripts as UD.bloom(url, options).
   * ------------------------------------------------------------------ */
  function bloom(url, opts) {
    opts = opts || {};
    if (busy) return false;
    busy = true;
    pendingPop = false;
    var push = !opts.pop;
    var reduce = reducedMotion();
    closeDialogs();
    if (opts.tab) slideTo(tabLink(TAB_OF_PAGE[fileOf(url)]));
    var c = cover({ reduce: reduce });

    if (!canSwap) { handOver(url, c); return true; }

    var target = url;
    var page = load(target);

    function settle() {
      // back/forward pressed while the overlay was coming in: show that page instead
      if (pendingPop) {
        pendingPop = false;
        push = false;
        target = location.href;
        slideTo(tabLink(TAB_OF_PAGE[fileOf(target)]));
        if (keyOf(target) === rendered) return Promise.resolve();
        page = load(target);
      }
      return Promise.all([page, c.shown]).then(function (r) {
        if (pendingPop) return settle();
        if (push) {
          // Bookmark where we are on the page we leave, for the back button.
          positions[entryId] = window.scrollY;
          stamp(entryId);
          // The browser then leaves scrolling to us, so nothing jumps before the overlay is up.
          try { history.scrollRestoration = 'manual'; } catch (e) { /* ignore */ }
          entryId = newId();
          history.pushState({ bloomId: entryId }, '', target);
          pushed = true;
          push = false;
        }
        swap(r[0], target);
        // A new page starts at the top; back/forward return to the bookmarked position.
        scrollToY(positions[entryId] || 0);
        c.el.style.top = headerBottom() + 'px';
      });
    }

    return settle().then(function () {
      var hold = reduce ? 0 : BLOOM.logoDelay + BLOOM.logoMinVisible - logoClock(c);
      return wait(hold).then(frames);
    }).then(function () {
      return reveal(c);
    }).then(finish, function (err) {
      // Could not fetch or render: fall back to a normal page load.
      if (window.console) console.warn('Bloom: full page load instead.', err);
      handOver(target, c, !push);
    });
    return true;
  }
  UD.bloom = bloom;

  function finish() {
    busy = false;
    if (pendingPop) {
      pendingPop = false;
      if (keyOf(location.href) !== rendered) bloom(location.href, { tab: true, pop: true });
    }
  }

  function closeDialogs() {
    Array.prototype.forEach.call(document.querySelectorAll('dialog[open]'), function (d) {
      if (d.id !== 'join') { try { d.close(); } catch (e) { /* ignore */ } }
    });
  }

  /* ------------------------------------------------------------------
   * file:// (browsers do not allow fetch there) or a failed fetch:
   * play the first half, load the page normally, play the second half
   * ------------------------------------------------------------------ */
  function handOver(url, c, replace) {
    var until = c.reduce || !c.logoIn ? c.shown : Promise.all([c.shown, finished(c.logoIn)]);
    return until.then(function () {
      try {
        sessionStorage.setItem(FLAG, JSON.stringify({
          to: pageOf(url),
          at: Date.now(),
          logoAt: Date.now() - Math.max(0, logoClock(c) - BLOOM.logoDelay)   // when the logo first showed
        }));
      } catch (e) { /* storage blocked: the page simply loads */ }
      if (replace) location.replace(url); else location.assign(url);
    });
  }

  function arrive() {
    var flag = null;
    try {
      flag = JSON.parse(sessionStorage.getItem(FLAG) || 'null');
      sessionStorage.removeItem(FLAG);
    } catch (e) { flag = null; }
    if (!flag || !canFallback || flag.to !== pageOf(location.href) || Date.now() - flag.at > 5000) return;

    busy = true;
    var c = cover({ reduce: reducedMotion(), instant: true });
    function go2() {
      var hold = c.reduce ? 0 : flag.logoAt + BLOOM.logoMinVisible - Date.now();
      wait(hold).then(frames).then(function () { return reveal(c); }).then(finish);
    }
    if (document.readyState === 'loading') nativeAdd.call(document, 'DOMContentLoaded', go2);
    else go2();
  }

  /* ------------------------------------------------------------------
   * Wiring
   * ------------------------------------------------------------------ */
  if (!canSwap && !canFallback) return;

  /** A link that opens with Bloom: the nav tabs, startup cards and funding pills (all marked data-bloom). */
  function bloomLink(el) {
    var a = el && el.closest ? el.closest('a[data-bloom][href]') : null;
    if (!a || a.target || a.hasAttribute('download')) return null;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin && location.protocol !== 'file:') return null;
    if (a.closest('.seg') && !TAB_PAGES[fileOf(url.href)]) return null;
    return a;
  }

  // One click handler for every Bloom link. Cmd/Ctrl/Shift/Alt-clicks and
  // middle-clicks are left to the browser (new tab or window, no transition).
  nativeAdd.call(document, 'click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = bloomLink(e.target);
    if (!a) return;
    e.preventDefault();
    if (busy) return;                                    // one transition at a time
    var tab = !!a.closest('.seg');
    // Already there: the active tab (whatever its filters), or the same company page.
    if (tab ? pageOf(a.href) === pageOf(location.href) : keyOf(a.href) === keyOf(location.href)) return;
    var ticker = a.closest('.ticker');
    if (ticker) ticker.classList.add('ticker-frozen');   // a clicked pill stays under the cursor
    bloom(a.href, { tab: tab });
  });

  if (canSwap) {
    entryId = (history.state && history.state.bloomId) || stamp(newId());

    // Warm the cache when a Bloom link is about to be clicked (once per page type).
    var warm = function (e) {
      var a = bloomLink(e.target);
      if (!a) return;
      var path = pageOf(a.href);
      if (warmed[path] || keyOf(a.href) === rendered) return;
      warmed[path] = true;
      load(a.href).catch(function () { warmed[path] = false; });
    };
    nativeAdd.call(document, 'pointerover', warm);
    nativeAdd.call(document, 'focusin', warm);

    nativeAdd.call(window, 'popstate', function () {
      positions[entryId] = window.scrollY;               // bookmark the entry we are leaving
      entryId = (history.state && history.state.bloomId) || stamp(newId());
      if (keyOf(location.href) === rendered) return;     // only the #hash changed
      if (busy) { pendingPop = true; return; }
      bloom(location.href, { tab: true, pop: true });
    });
  }

  // Leaving for another page normally: let the browser restore scroll as usual when coming back.
  nativeAdd.call(window, 'pagehide', function () {
    try { history.scrollRestoration = 'auto'; } catch (e) { /* ignore */ }
  });
  // Restored from the back/forward cache: clear anything left over from a hand-over.
  nativeAdd.call(window, 'pageshow', function (e) {
    if (!e.persisted) return;
    Array.prototype.forEach.call(document.querySelectorAll('.bloom-cover, .bloom-logo, .seg-indicator'), function (el) {
      el.parentNode.removeChild(el);
    });
    var seg = document.querySelector('.seg');
    if (seg) seg.classList.remove('seg-sliding', 'seg-settling');
    Array.prototype.forEach.call(document.querySelectorAll('.ticker-frozen'), function (t) { t.classList.remove('ticker-frozen'); });
    setActive(tabLink(document.body.getAttribute('data-page')));
    busy = false;
    pendingPop = false;
    if (pushed) { try { history.scrollRestoration = 'manual'; } catch (err) { /* ignore */ } }
  });

  // Track what this page's own script adds, so it can be removed on the first swap.
  if (canSwap && document.readyState === 'loading') {
    var first = Array.prototype.filter.call(document.querySelectorAll('script[src]'), function (s) {
      return /(^|\/)pages\//.test(s.getAttribute('src'));
    })[0];
    scope.script = first || null;
    startCapture();
    nativeAdd.call(document, 'DOMContentLoaded', stopCapture);
  }

  arrive();
})();
