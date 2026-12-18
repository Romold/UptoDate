/*
 * Website images for new startups.
 *
 * For each startup with a website link from the article, the homepage is
 * opened once in headless Chromium (with the tracker's own User-Agent, after a
 * robots.txt check) and the first screen is saved as a small WebP that fits
 * the site's 760x400 cover frames. Cookie banners are hidden with CSS; nothing
 * on the page is ever clicked. If the site shows a bot check or CAPTCHA, the
 * name of the company is not on the page, or the screenshot comes out blank,
 * the site's own share image (og:image) is tried; otherwise nothing is saved
 * and the site keeps painting its own cover art for that startup.
 */
import fs from 'node:fs';
import path from 'node:path';
import { companyKey, daysBetween } from './text.mjs';

const W = 760, H = 400;          // saved size (the site's cover frame)
const VIEW = { width: 1280, height: 674 }; // same 1.9:1 shape

const HIDE_CSS = `
#onetrust-consent-sdk, #onetrust-banner-sdk, #CybotCookiebotDialog, #CybotCookiebotDialogBodyUnderlay, #usercentrics-root,
#usercentrics-cmp-ui, #didomi-host, .didomi-popup-backdrop, .qc-cmp2-container, #qc-cmp2-container, #truste-consent-track,
.truste_overlay, #iubenda-cs-banner, #cmplz-cookiebanner-container, .cmplz-cookiebanner, #BorlabsCookieBox, #axeptio_overlay,
#tarteaucitronRoot, .klaro, #termly-code-snippet-support, .osano-cm-window, .osano-cm-dialog, #cookie-law-info-bar,
.cky-consent-container, .cky-overlay, .cc-window, .cc-banner, .cookie-notice, #cookie-notice, #cookie-banner, .cookie-banner,
#cookiebanner, .cookiebanner, #cookie-consent, .cookie-consent, #gdpr-cookie-message, .gdpr-banner, #hs-eu-cookie-confirmation,
#ez-cookie-dialog-wrapper, #sp_message_container, div[id^="sp_message_container"], iframe[id^="sp_message_iframe"],
iframe[src*="consent"], iframe[src*="cookiebot"], #shopify-pc__banner, .fc-consent-root, #pandectes-banner, #moove_gdpr_cookie_info_bar,
.wpcc-container, #wpcc-container, #consent_blackbar, #cookiescript_injected, .cookie-popup, .consent-banner, .consent-modal
{ display: none !important; visibility: hidden !important; }
html, body { overflow: auto !important; }
*, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
`;

/** Hide other fixed or sticky boxes that are clearly about cookies or consent. Only hides; never clicks. */
function hideConsentBoxes() {
  const words = /\b(cookie|cookies|consent|gdpr|privacy settings|datenschutz|cookie-einstellungen|accepter|aceptar|akzeptieren)\b/i;
  for (const el of document.querySelectorAll('body *')) {
    const st = getComputedStyle(el);
    if (st.position !== 'fixed' && st.position !== 'sticky') continue;
    const r = el.getBoundingClientRect();
    if (r.width * r.height < 20000) continue;
    if (words.test((el.innerText || '').slice(0, 2000))) el.style.setProperty('display', 'none', 'important');
  }
  document.documentElement.style.setProperty('overflow', 'auto', 'important');
  document.body && document.body.style.setProperty('overflow', 'auto', 'important');
  window.scrollTo(0, 0);
}

const CHALLENGE = /(just a moment|attention required|verify (that )?you are (a )?human|are you a robot|checking your browser|access denied|captcha|ddos protection|request blocked|bot detection)/i;
const PARKED = /(this domain (is|may be) for sale|buy this domain|domain parking|parked free|website coming soon|under construction)/i;

/** Draw an image (data URL) into a 760x400 cover-cropped WebP; report if it is blank. */
async function toWebp(page, dataUrl) {
  return page.evaluate(async ({ dataUrl, W, H }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const scale = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    const px = g.getImageData(0, 0, W, H).data;
    let n = 0, sum = 0, sq = 0;
    for (let i = 0; i < px.length; i += 4 * 97) { const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; sum += l; sq += l * l; n++; }
    const sd = Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2));
    return { webp: c.toDataURL('image/webp', 0.74), sd, w: img.naturalWidth, h: img.naturalHeight };
  }, { dataUrl, W, H });
}

function nameOnPage(name, domain, pageText) {
  const key = companyKey(name);
  const text = companyKey(pageText);
  if (key.length >= 3 && text.includes(key)) return true;
  const label = String(domain || '').split('.')[0].replace(/[^a-z0-9]/g, '');
  return key.length >= 3 && label.length >= 3 && (label.includes(key) || key.includes(label)) && text.includes(label);
}

/** Pick the startups that still need an image. */
export function needingImages(t, today) {
  return t.startups
    .filter((s) => !s.image && s.website)
    .filter((s) => !s.imageTried || ((s.imageTries || 0) < 3 && daysBetween(s.imageTried, today) >= 7))
    .sort((a, b) => (a.added < b.added ? 1 : -1));
}

/**
 * Capture images for up to `max` startups. Mutates the tracker entries:
 * image (web path), imageTried, imageTries, imageNote.
 */
export async function captureImages(t, { client, userAgent, max, outDir, webDir, today, log, launch }) {
  const todo = needingImages(t, today).slice(0, max);
  if (!todo.length) return { tried: 0, saved: 0 };
  const { chromium } = await import('playwright');
  const browser = await (launch ? launch() : chromium.launch());
  let saved = 0;
  try {
    const context = await browser.newContext({
      userAgent, viewport: VIEW, deviceScaleFactor: 1, locale: 'en-GB', serviceWorkers: 'block', acceptDownloads: false,
      javaScriptEnabled: true, bypassCSP: false
    });
    const conv = await context.newPage();
    await conv.setContent('<!doctype html><title>convert</title>');
    fs.mkdirSync(outDir, { recursive: true });

    for (const s of todo) {
      s.imageTried = today;
      s.imageTries = (s.imageTries || 0) + 1;
      const note = (n) => { s.imageNote = n; log('image', { startup: s.slug, result: n }); };
      let page;
      try {
        await client.waitTurn(s.website);
        page = await context.newPage();
        const res = await page.goto(s.website, { waitUntil: 'domcontentloaded', timeout: 30000 });
        if (!res) { note('no response'); continue; }
        if (res.status() >= 400) { note(`HTTP ${res.status()}`); continue; }
        await page.waitForLoadState('load', { timeout: 12000 }).catch(() => {});
        await page.waitForTimeout(2500);
        const info = await page.evaluate(() => ({
          title: document.title || '',
          text: (document.body && document.body.innerText || '').slice(0, 20000),
          og: (document.querySelector('meta[property="og:image"], meta[name="og:image"], meta[name="twitter:image"]') || {}).content || '',
          site: (document.querySelector('meta[property="og:site_name"]') || {}).content || ''
        }));
        if (CHALLENGE.test(info.title) || CHALLENGE.test(info.text.slice(0, 600))) { note('bot check or CAPTCHA shown, skipped'); continue; }
        if (PARKED.test(info.title + ' ' + info.text.slice(0, 1500))) { note('parked or placeholder page, skipped'); continue; }
        if (!nameOnPage(s.name, s.domain, info.title + ' ' + info.site + ' ' + info.text)) { note('company name not found on the page, skipped'); continue; }

        await page.addStyleTag({ content: HIDE_CSS }).catch(() => {});
        await page.evaluate(hideConsentBoxes).catch(() => {});
        await page.waitForTimeout(400);
        const png = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
        let out = await toWebp(conv, 'data:image/png;base64,' + png.toString('base64'));
        let how = 'homepage screenshot';
        if (out.sd < 6 && info.og) {
          // Blank screenshot (common on sites that draw everything late): try the site's own share image.
          const og = new URL(info.og, page.url()).href;
          await client.waitTurn(og);
          const r = await context.request.get(og, { timeout: 20000, maxRedirects: 3 });
          const type = r.headers()['content-type'] || '';
          if (r.ok() && /^image\//.test(type)) {
            out = await toWebp(conv, `data:${type.split(';')[0]};base64,` + (await r.body()).toString('base64'));
            how = 'the site’s share image';
          }
        }
        if (out.sd < 6) { note('page came out blank, skipped'); continue; }
        const file = path.join(outDir, s.slug + '.webp');
        fs.writeFileSync(file, Buffer.from(out.webp.split(',')[1], 'base64'));
        s.image = `${webDir}/${s.slug}.webp`;
        note(how);
        saved++;
      } catch (e) {
        note((e.reason === 'robots' ? 'robots.txt disallows the homepage' : 'failed: ' + String(e.message).split('\n')[0].slice(0, 160)));
      } finally {
        if (page) await page.close().catch(() => {});
      }
    }
    await context.close();
  } finally {
    await browser.close();
  }
  return { tried: todo.length, saved };
}
