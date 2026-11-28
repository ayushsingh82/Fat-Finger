import { decide } from './decide.ts';
import { priceQuorum, stockTally } from './quorum.ts';
import { askMiner, extractBool, extractNumber, listMiners } from './telegraph.ts';
import type { Candidate, Decision, LedgerEntry, Miner, MinerAnswer, Verification } from './types.ts';

export const PRICE_INTENT = 'LIVE_SHELF_PRICE_GENERAL';
export const STOCK_INTENT = 'SKU_IN_STOCK_GENERAL';

export type VerifyOpts = {
  k: number; tolBps: number; maxSpendUsd: number;
  minersFor?: (intent: string) => Promise<Miner[]>;
};

export class SpendCap extends Error {}

// Some miners (Shelf Truth) want a domain, not a store name.
const DOMAINS: Record<string, string> = { target: 'target.com', walmart: 'walmart.com', tesco: 'tesco.com', carrefour: 'carrefour.com', aldi: 'aldi.com', lidl: 'lidl.com', costco: 'costco.com', kroger: 'kroger.com', amazon: 'amazon.com' };
const storeKey = (s: string) => DOMAINS[s.trim().toLowerCase().split(/[\s,(-]/)[0]] ?? s;

export async function verify(c: Candidate, o: VerifyOpts): Promise<{ decision: Decision; ledger: LedgerEntry[] }> {
  const minersFor = o.minersFor ?? listMiners;
  const ledger: LedgerEntry[] = [];
  let spent = 0;

  const run = async (intent: string, params: Record<string, unknown>, field: 'price' | 'in_stock'): Promise<MinerAnswer[]> => {
    const miners = (await minersFor(intent)).slice(0, o.k);
    const answers: MinerAnswer[] = [];
    for (const m of miners) {
      if (spent + (m.costUsd || 0.01) > o.maxSpendUsd) throw new SpendCap(`per-candidate cap ${o.maxSpendUsd} reached`);
      const mock = (mm: Miner) => field === 'price' ? { price: c.listedPrice * (1 + (Number(mm.id.slice(-1)) % 3 - 1) * 0.002), currency: c.currency } : { in_stock: true };
      const r = await askMiner(m, intent, params, mock);
      spent += r.costUsd;
      if (r.costUsd > 0) ledger.push({ ts: new Date().toISOString(), candidateId: c.id, minerId: m.id, intent, costUsd: r.costUsd, receiptHash: r.receiptHash });
      answers.push({
        minerId: m.id, minerName: m.name, intent, ok: r.ok, costUsd: r.costUsd, receiptHash: r.receiptHash, durationMs: r.durationMs, error: r.error,
        price: r.ok && field === 'price' ? extractNumber(r.result, 'price') : undefined,
        inStock: r.ok && field === 'in_stock' ? extractBool(r.result, 'in_stock') : undefined,
      });
    }
    return answers;
  };

  const store = c.store ?? 'unknown';
  const priceAnswers = await run(PRICE_INTENT, { product: c.productCode, store }, 'price');
  const stockAnswers = await run(STOCK_INTENT, { sku: c.productCode, retailer: storeKey(store) }, 'in_stock');
  const verification: Verification = {
    candidateId: c.id, priceAnswers, stockAnswers,
    price: priceQuorum(priceAnswers, o.tolBps), stock: stockTally(stockAnswers),
    totalCostUsd: [...priceAnswers, ...stockAnswers].reduce((s, a) => s + a.costUsd, 0),
  };
  return { decision: decide(c, verification, { tolBps: o.tolBps, minAgree: 2 }), ledger };
}
