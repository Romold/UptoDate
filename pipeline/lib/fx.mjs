/*
 * Exchange rates for totals and for matching the same round reported in two
 * currencies. Rounds keep the currency they were announced in; only sums and
 * comparisons use these rates. Source: the European Central Bank's daily
 * reference rates. If they cannot be fetched, the last saved rates are used.
 */
const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';

/** Approximate starting rates (euros per unit), used only until the first ECB download works. */
export const FALLBACK_EUR_PER = {
  EUR: 1, USD: 0.86, GBP: 1.15, CHF: 1.07, SEK: 0.091, NOK: 0.085, DKK: 0.134, PLN: 0.235, CZK: 0.041,
  HUF: 0.0026, RON: 0.197, BGN: 0.511, ISK: 0.0071, TRY: 0.022, JPY: 0.0057, CAD: 0.62, AUD: 0.57,
  ILS: 0.25, INR: 0.0099, CNY: 0.12, SGD: 0.66
};

export function parseEcb(xmlText) {
  const date = (xmlText.match(/time=['"](\d{4}-\d{2}-\d{2})['"]/) || [])[1] || '';
  const eurPer = { EUR: 1 };
  for (const m of xmlText.matchAll(/currency=['"]([A-Z]{3})['"]\s+rate=['"]([\d.]+)['"]/g)) {
    const perEur = Number(m[2]);
    if (perEur > 0) eurPer[m[1]] = 1 / perEur;
  }
  if (Object.keys(eurPer).length < 10 || !date) throw new Error('unexpected ECB file');
  return { date, source: 'ECB', eurPer };
}

/** Latest rates: ECB if reachable, otherwise what the tracker saved last time. */
export async function loadRates(client, saved, log = () => {}) {
  try {
    const res = await client.get(ECB_URL, { accept: 'application/xml' });
    const fx = parseEcb(res.text);
    return { ...fx, eurPer: { ...FALLBACK_EUR_PER, ...(saved && saved.eurPer), ...fx.eurPer } };
  } catch (e) {
    log('fx', { result: 'using saved rates', detail: e.message });
    return saved && saved.eurPer ? saved : { date: '', source: 'built-in estimate', eurPer: { ...FALLBACK_EUR_PER } };
  }
}

/** Convert millions in `currency` to millions of euros (null when unknown). */
export function toEur(amount, currency, fx) {
  if (amount == null || !currency) return null;
  const rate = fx && fx.eurPer && fx.eurPer[currency];
  return rate ? amount * rate : null;
}
