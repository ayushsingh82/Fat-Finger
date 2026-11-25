import { agree, mean } from './agree.ts';
import type { MinerAnswer, Quorum } from './types.ts';

/** Largest cluster of prices that agree with a pivot within tolBps. */
export function priceQuorum(answers: MinerAnswer[], tolBps: number): Quorum {
  const vals = answers.filter((a) => a.ok && a.price !== undefined).map((a) => a.price as number);
  let best: number[] = [];
  for (const p of vals) {
    const cluster = vals.filter((v) => agree(v, p, tolBps));
    if (cluster.length > best.length) best = cluster;
  }
  return { asked: answers.length, valid: vals.length, agreeing: best.length, agreedValue: best.length ? mean(best) : undefined };
}

export function stockTally(answers: MinerAnswer[]) {
  const v = answers.filter((a) => a.ok && a.inStock !== undefined);
  return { asked: answers.length, valid: v.length, yes: v.filter((a) => a.inStock).length, no: v.filter((a) => !a.inStock).length };
}
