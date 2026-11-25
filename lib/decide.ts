import { agree } from './agree.ts';
import type { Candidate, Decision, Verification } from './types.ts';

export type DecideOpts = { tolBps: number; minAgree: number };

/**
 * BUY_SIMULATED  : >=minAgree miners agree on price AND that price matches the low listing AND stock confirmed (no 'no', >=1 'yes')
 * SKIP           : price quorum says the low price is NOT real, or stock says out of stock
 * NEEDS_REVIEW   : not enough valid answers / disagreement / stock unknown
 */
export function decide(c: Candidate, v: Verification, o: DecideOpts, now = new Date()): Decision {
  const reasons: string[] = [];
  let verdict: Decision['verdict'];
  const pq = v.price;
  if (pq.valid < o.minAgree) {
    verdict = 'NEEDS_REVIEW'; reasons.push(`only ${pq.valid} valid price answers (need ${o.minAgree})`);
  } else if (pq.agreeing < o.minAgree || pq.agreedValue === undefined) {
    verdict = 'NEEDS_REVIEW'; reasons.push(`miners disagree on price (${pq.agreeing}/${pq.valid} agree)`);
  } else if (!agree(pq.agreedValue, c.listedPrice, o.tolBps)) {
    verdict = 'SKIP'; reasons.push(`confirmed price ${pq.agreedValue.toFixed(2)} != listed ${c.listedPrice.toFixed(2)}: low price not confirmed`);
  } else if (v.stock.no > 0 && v.stock.no >= v.stock.yes) {
    verdict = 'SKIP'; reasons.push('stock check says unavailable');
  } else if (v.stock.yes === 0) {
    verdict = 'NEEDS_REVIEW'; reasons.push('price confirmed but no miner confirmed stock');
  } else {
    verdict = 'BUY_SIMULATED'; reasons.push(`price confirmed by ${pq.agreeing}/${pq.valid} miners at ${pq.agreedValue.toFixed(2)}; stock yes=${v.stock.yes} no=${v.stock.no}`);
  }
  return {
    candidateId: c.id, verdict, reasons, verification: v, decidedAt: now.toISOString(),
    simulatedOrderId: verdict === 'BUY_SIMULATED' ? `sim-${c.id}-${now.getTime()}` : undefined,
  };
}
