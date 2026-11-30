import { median } from './agree.ts';
import type { Candidate, PriceRecord } from './types.ts';

/** One market = one country and currency. Prices are never converted across currencies. */
export type Market = {
  country: string; currency: string; n: number; stores: number;
  min: number; median: number; max: number; spreadPct: number;
  cheapestStore?: string; cheapestPrice: number; latest?: string;
};

export type MarketReport = { productCode: string; productName?: string; markets: Market[]; records: number };

/**
 * Pure. Summarise one product's shelf prices per market (country + currency).
 * spreadPct = how far the highest price in a market is above the lowest. A large spread inside
 * one market is either a real deal or a typo, which is what the paid verification then checks.
 */
export function marketReport(recs: PriceRecord[]): MarketReport {
  const valid = recs.filter((r) => r.price > 0 && r.currency);
  const by = new Map<string, PriceRecord[]>();
  for (const r of valid) {
    const k = `${r.country ?? '??'}|${r.currency}`;
    by.set(k, [...(by.get(k) ?? []), r]);
  }
  const markets = [...by.entries()].map(([k, rs]): Market => {
    const [country, currency] = k.split('|');
    const prices = rs.map((r) => r.price);
    const cheapest = rs.reduce((a, b) => (b.price < a.price ? b : a));
    const min = Math.min(...prices), max = Math.max(...prices);
    return {
      country, currency, n: rs.length, stores: new Set(rs.map((r) => r.store ?? r.storeId ?? '?')).size,
      min, median: median(prices), max, spreadPct: Math.round(((max / min - 1) * 100) * 10) / 10,
      cheapestStore: cheapest.store, cheapestPrice: cheapest.price,
      latest: rs.map((r) => r.date).sort().at(-1),
    };
  }).sort((a, b) => b.n - a.n);
  return { productCode: valid[0]?.productCode ?? '', productName: valid.find((r) => r.productName)?.productName, markets, records: valid.length };
}

export type WatchDiff = {
  appeared: Candidate[];      // flagged now, not flagged before
  resolved: Candidate[];      // flagged before, not flagged now
  changed: { id: string; from: number; to: number; productName?: string }[];   // same flag, listed price moved
};

/** Pure. Catalogue monitoring: what changed between two scans of the same watch list. */
export function diffWatch(prev: Candidate[], curr: Candidate[]): WatchDiff {
  const key = (c: Candidate) => `${c.productCode}|${c.store ?? ''}`;
  const p = new Map(prev.map((c) => [key(c), c]));
  const n = new Map(curr.map((c) => [key(c), c]));
  return {
    appeared: curr.filter((c) => !p.has(key(c))),
    resolved: prev.filter((c) => !n.has(key(c))),
    changed: curr.flatMap((c) => {
      const o = p.get(key(c));
      return o && o.listedPrice !== c.listedPrice ? [{ id: c.id, from: o.listedPrice, to: c.listedPrice, productName: c.productName }] : [];
    }),
  };
}
