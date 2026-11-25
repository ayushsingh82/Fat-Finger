/** Our Track-2 miner logic: SKU_IN_STOCK over public Shopify storefront JSON. */
export type StockAnswer = { sku: string; retailer: string; in_stock: boolean; quantity?: number; matched: string };

const HOST = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
export const validHost = (h: string) => HOST.test(h) && !/^(localhost|.*\.local|.*\.internal)$/i.test(h);

/** Pure: find a variant (by sku or numeric variant id) or product (by handle) in a products.json payload. */
export function checkStock(payload: any, sku: string, retailer: string): StockAnswer | null {
  const want = sku.trim().toLowerCase();
  for (const p of payload?.products ?? []) {
    for (const v of p.variants ?? []) {
      if (String(v.sku ?? '').toLowerCase() === want || String(v.id) === want) {
        return { sku, retailer, in_stock: Boolean(v.available), matched: `variant:${v.id}` };
      }
    }
    if (String(p.handle ?? '').toLowerCase() === want) {
      const avail = (p.variants ?? []).some((v: any) => v.available);
      return { sku, retailer, in_stock: avail, matched: `handle:${p.handle}` };
    }
  }
  return null;
}

export async function lookup(sku: string, retailer: string): Promise<StockAnswer | null> {
  if (!validHost(retailer)) throw new Error('invalid retailer host');
  const r = await fetch(`https://${retailer}/products.json?limit=250`, { signal: AbortSignal.timeout(10000), redirect: 'error' });
  if (!r.ok) throw new Error(`store HTTP ${r.status}`);
  return checkStock(await r.json(), sku, retailer);
}
