import { median } from './agree.ts';
import type { Candidate, PriceRecord } from './types.ts';

const API = 'https://prices.openfoodfacts.org/api/v1/prices';

/** Free Stage 0 source: newest crowd-sourced shelf prices from Open Prices. */
export async function fetchRecentPrices(size = 100, page = 1): Promise<PriceRecord[]> {
  const r = await fetch(`${API}?size=${size}&page=${page}&order_by=-created`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`open prices HTTP ${r.status}`);
  const j = (await r.json()) as { items?: any[] };
  return (j.items ?? []).filter((x) => typeof x.price === 'number' && x.product_code).map(toRecord);
}

/** Free: history for one product (same barcode), to build a reference. */
export async function fetchHistory(productCode: string, size = 50): Promise<PriceRecord[]> {
  const r = await fetch(`${API}?product_code=${encodeURIComponent(productCode)}&size=${size}`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`open prices history HTTP ${r.status}`);
  const j = (await r.json()) as { items?: any[] };
  return (j.items ?? []).filter((x) => typeof x.price === 'number').map(toRecord);
}

const toRecord = (x: any): PriceRecord => ({
  id: x.id, productCode: String(x.product_code), productName: x.product?.product_name ?? undefined,
  price: x.price, currency: x.currency, date: x.date, store: x.location?.osm_name ?? undefined, storeId: x.location_id ?? undefined,
  country: x.location?.osm_address_country_code ?? undefined,
});

export type ScanOpts = { minHistory?: number; minDiscountPct?: number; maxDiscountPct?: number };

/**
 * Pure. Given a fresh record and the product's other records (same currency),
 * flag it if it is far below the median of the others.
 * maxDiscountPct drops absurd values (>95% off is usually a data-entry error, not a deal).
 */
export function detect(fresh: PriceRecord, history: PriceRecord[], o: ScanOpts = {}, now = new Date()): Candidate | null {
  const minHistory = o.minHistory ?? 4;
  const minDisc = o.minDiscountPct ?? 40;
  const maxDisc = o.maxDiscountPct ?? 95;
  const others = history.filter((h) => h.id !== fresh.id && h.currency === fresh.currency && h.price > 0).map((h) => h.price);
  if (others.length < minHistory || fresh.price <= 0) return null;
  const ref = median(others);
  const discountPct = (1 - fresh.price / ref) * 100;
  if (discountPct < minDisc || discountPct > maxDisc) return null;
  return {
    id: `c${fresh.id}`, productCode: fresh.productCode, productName: fresh.productName, store: fresh.store,
    listedPrice: fresh.price, refPrice: ref, discountPct: Math.round(discountPct * 10) / 10, currency: fresh.currency,
    sampleSize: others.length, seenOn: fresh.date, foundAt: now.toISOString(),
  };
}

const CONCURRENCY = 12;   // polite but fast: history lookups run in parallel batches

export async function scan(o: ScanOpts & { size?: number; maxCandidates?: number } = {}): Promise<{ scanned: number; candidates: Candidate[] }> {
  const fresh = await fetchRecentPrices(o.size ?? 100);
  const max = o.maxCandidates ?? 10;
  const seen = new Set<string>();
  const unique = fresh.filter((f) => (seen.has(f.productCode) ? false : (seen.add(f.productCode), true)));
  const out: Candidate[] = [];
  for (let i = 0; i < unique.length && out.length < max; i += CONCURRENCY) {
    const batch = await Promise.all(unique.slice(i, i + CONCURRENCY).map(async (f) => {
      try { return detect(f, await fetchHistory(f.productCode), o); } catch { return null; }   // one failed lookup must not sink the scan
    }));
    for (const c of batch) if (c && out.length < max) out.push(c);
  }
  return { scanned: fresh.length, candidates: out };
}
