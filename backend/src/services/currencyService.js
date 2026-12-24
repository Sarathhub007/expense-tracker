import { env } from '../config/env.js';

const FALLBACK_RATES = {
  USD: 1,
  INR: 84.5,
  EUR: 0.92,
  GBP: 0.79,
  JPY: 154.2,
  CAD: 1.39,
  AUD: 1.54,
};

let cache = {
  base: 'USD',
  rates: FALLBACK_RATES,
  updatedAt: 0,
  source: 'fallback',
};

const TTL_MS = 60 * 60 * 1000; // 1 hour cache

export const getExchangeRates = async (base = 'USD') => {
  const now = Date.now();
  if (cache.base === base && now - cache.updatedAt < TTL_MS && cache.source === 'live') {
    return cache;
  }

  try {
    const url = env.exchangeRateApiKey
      ? `https://v6.exchangerate-api.com/v6/${env.exchangeRateApiKey}/latest/${base}`
      : `https://open.er-api.com/v6/latest/${base}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!resp.ok) throw new Error(`ExchangeRate HTTP ${resp.status}`);
    const data = await resp.json();
    const rawRates = data.conversion_rates || data.rates;
    if (!rawRates) throw new Error('Malformed rates response');

    const picked = {};
    for (const code of Object.keys(FALLBACK_RATES)) {
      if (rawRates[code]) picked[code] = rawRates[code];
    }

    cache = {
      base,
      rates: { ...FALLBACK_RATES, ...picked },
      updatedAt: now,
      source: 'live',
    };
    return cache;
  } catch {
    // Re-base fallback rates cleanly
    const baseRate = FALLBACK_RATES[base] || 1;
    const rates = {};
    for (const [k, v] of Object.entries(FALLBACK_RATES)) {
      rates[k] = Number((v / baseRate).toFixed(4));
    }
    return {
      base,
      rates,
      updatedAt: now,
      source: 'fallback',
    };
  }
};
