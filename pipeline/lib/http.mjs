/*
 * A polite HTTP client:
 *   - checks robots.txt (RFC 9309) for every URL, including each redirect hop;
 *   - waits at least LIMITS.minDelayMs between requests to the same host,
 *     longer if robots.txt asks for a Crawl-delay;
 *   - sends a clear User-Agent and nothing that pretends to be a browser;
 *   - gives up (and says why) instead of retrying hard. 403s, 429s, challenge
 *     pages and paywalls are never worked around.
 */
import robotsParser from 'robots-parser';

export class FetchError extends Error {
  constructor(message, { status = 0, url = '', reason = 'error' } = {}) {
    super(message);
    this.status = status;
    this.url = url;
    this.reason = reason; // 'robots' | 'http' | 'network' | 'too-large' | 'crawl-delay' | 'error'
  }
}

const sleepReal = (ms) => new Promise((r) => setTimeout(r, ms));

export class PoliteClient {
  constructor({ userAgent, botName, minDelayMs = 5000, timeoutMs = 25000, maxBytes = 3_000_000, fetchImpl, sleep, log } = {}) {
    this.userAgent = userAgent;
    this.botName = botName;
    this.minDelayMs = minDelayMs;
    this.timeoutMs = timeoutMs;
    this.maxBytes = maxBytes;
    this.fetch = fetchImpl || globalThis.fetch;
    this.sleep = sleep || sleepReal;
    this.log = log || (() => {});
    this.robots = new Map();   // origin -> Promise<{ allowed(url), delayMs }>
    this.lastAt = new Map();   // host -> timestamp of the last request
    this.requests = 0;
  }

  /** Wait until this host may be asked again. */
  async _pace(host, delayMs) {
    const last = this.lastAt.get(host);
    if (last != null) {
      const wait = last + delayMs - Date.now();
      if (wait > 0) await this.sleep(wait);
    }
    this.lastAt.set(host, Date.now());
  }

  async _raw(url, accept) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), this.timeoutMs);
    this.requests++;
    try {
      const res = await this.fetch(url, {
        redirect: 'manual',
        signal: ctl.signal,
        headers: { 'user-agent': this.userAgent, accept: accept || '*/*', 'accept-language': 'en' }
      });
      const len = Number(res.headers.get('content-length') || 0);
      if (len > this.maxBytes) throw new FetchError(`response too large (${len} bytes)`, { url, status: res.status, reason: 'too-large' });
      let text = '';
      if (res.body && res.status < 300) {
        const reader = res.body.getReader();
        const chunks = [];
        let size = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.length;
          if (size > this.maxBytes) { ctl.abort(); throw new FetchError('response too large', { url, status: res.status, reason: 'too-large' }); }
          chunks.push(value);
        }
        text = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
      } else if (res.body) {
        await res.body.cancel().catch(() => {});
      }
      return { status: res.status, headers: res.headers, text };
    } catch (e) {
      if (e instanceof FetchError) throw e;
      throw new FetchError(e.name === 'AbortError' ? 'timed out' : String((e.cause && e.cause.code) || e.message), { url, reason: 'network' });
    } finally {
      clearTimeout(timer);
    }
  }

  /** robots.txt rules for an origin, fetched once per run. */
  robotsFor(origin) {
    if (!this.robots.has(origin)) {
      this.robots.set(origin, (async () => {
        const url = origin + '/robots.txt';
        const host = new URL(origin).host;
        await this._pace(host, this.minDelayMs);
        let res;
        try {
          res = await this._raw(url, 'text/plain');
        } catch (e) {
          // Unreachable robots.txt: RFC 9309 says to assume everything is disallowed.
          this.log('robots', { origin, result: 'unreachable, treating as disallowed', detail: e.message });
          return { allowed: () => false, delayMs: this.minDelayMs, note: 'robots.txt unreachable' };
        }
        if (res.status >= 500) {
          this.log('robots', { origin, result: `HTTP ${res.status}, treating as disallowed` });
          return { allowed: () => false, delayMs: this.minDelayMs, note: `robots.txt HTTP ${res.status}` };
        }
        if (res.status >= 300 && res.status < 400) {
          // Follow one redirect for robots.txt itself (common for http->https or www).
          const loc = res.headers.get('location');
          if (loc) {
            const next = new URL(loc, url);
            if (next.pathname === '/robots.txt') {
              await this._pace(next.host, this.minDelayMs);
              try { res = await this._raw(next.href, 'text/plain'); } catch (e) { res = { status: 404, text: '' }; }
            }
          }
        }
        if (res.status >= 400) return { allowed: () => true, delayMs: this.minDelayMs, note: `no robots.txt (HTTP ${res.status})` };
        const rules = robotsParser(url, res.text || '');
        const crawlDelay = Number(rules.getCrawlDelay(this.botName)) || 0;
        return {
          allowed: (u) => rules.isAllowed(u, this.botName) !== false,
          delayMs: Math.max(this.minDelayMs, crawlDelay * 1000),
          note: crawlDelay ? `Crawl-delay ${crawlDelay}s` : ''
        };
      })());
    }
    return this.robots.get(origin);
  }

  async allowed(url) {
    const u = new URL(url);
    const r = await this.robotsFor(u.origin);
    return r.allowed(u.href);
  }

  /** For requests made elsewhere (the headless browser): check robots.txt and wait our turn. */
  async waitTurn(url) {
    const u = new URL(url);
    const r = await this.robotsFor(u.origin);
    if (!r.allowed(u.href)) throw new FetchError('disallowed by robots.txt', { url, reason: 'robots' });
    if (r.delayMs > 120000) throw new FetchError('Crawl-delay too long for this run', { url, reason: 'crawl-delay' });
    await this._pace(u.host, r.delayMs);
    this.requests++;
  }

  /**
   * GET a URL as text. Throws FetchError when robots.txt disallows it, the
   * server says no, or anything else goes wrong; callers log and move on.
   */
  async get(url, { accept, maxRedirects = 5 } = {}) {
    let current = url;
    for (let hop = 0; hop <= maxRedirects; hop++) {
      const u = new URL(current);
      if (!/^https?:$/.test(u.protocol)) throw new FetchError('not an http(s) URL', { url: current });
      const r = await this.robotsFor(u.origin);
      if (!r.allowed(u.href)) throw new FetchError('disallowed by robots.txt', { url: current, reason: 'robots' });
      if (r.delayMs > 120000) throw new FetchError(`Crawl-delay of ${r.delayMs / 1000}s is longer than this run allows`, { url: current, reason: 'crawl-delay' });
      await this._pace(u.host, r.delayMs);
      let res;
      try {
        res = await this._raw(u.href, accept);
      } catch (e) {
        if (e.reason !== 'network') throw e;
        // One gentle retry for a network hiccup.
        await this.sleep(Math.max(r.delayMs, 10000));
        this.lastAt.set(u.host, Date.now());
        res = await this._raw(u.href, accept);
      }
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get('location');
        if (!loc) throw new FetchError(`HTTP ${res.status} without a location`, { url: current, status: res.status, reason: 'http' });
        current = new URL(loc, u).href;
        continue;
      }
      if (res.status >= 400) {
        throw new FetchError(`HTTP ${res.status}`, { url: current, status: res.status, reason: 'http' });
      }
      return { url: current, status: res.status, contentType: res.headers.get('content-type') || '', text: res.text };
    }
    throw new FetchError('too many redirects', { url, reason: 'http' });
  }
}
