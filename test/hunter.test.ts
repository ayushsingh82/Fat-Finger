import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detect } from '../lib/scan.ts';
import { priceQuorum, stockTally } from '../lib/quorum.ts';
import { decide } from '../lib/decide.ts';
import { checkStock, validHost } from '../lib/provider.ts';
import { verify } from '../lib/verify.ts';
import type { Candidate, MinerAnswer, PriceRecord } from '../lib/types.ts';

const rec = (id: number, price: number, cur = 'EUR'): PriceRecord => ({ id, productCode: '123', price, currency: cur, date: '2026-11-20', store: 'S' });
const hist = [10, 10.2, 9.9, 10.1, 10.0].map((p, i) => rec(i + 1, p));

test('detect flags a ~60% drop', () => {
  const c = detect(rec(99, 4), hist);
  assert.ok(c); assert.ok(c!.discountPct > 55 && c!.discountPct < 65);
});
test('detect ignores normal price, tiny history, absurd 99% drop, other currency', () => {
  assert.equal(detect(rec(99, 9.5), hist), null);
  assert.equal(detect(rec(99, 4), hist.slice(0, 2)), null);
  assert.equal(detect(rec(99, 0.05), hist), null);
  assert.equal(detect(rec(99, 4, 'USD'), hist), null);
});

const ans = (price: number | undefined, ok = true): MinerAnswer => ({ minerId: 'x', intent: 'i', ok, price, costUsd: 0.01, durationMs: 1 });
const stk = (inStock: boolean | undefined): MinerAnswer => ({ minerId: 'x', intent: 'i', ok: true, inStock, costUsd: 0.01, durationMs: 1 });

test('priceQuorum clusters', () => {
  const q = priceQuorum([ans(4), ans(4.01), ans(9)], 100);
  assert.equal(q.agreeing, 2); assert.equal(q.valid, 3);
});

const cand: Candidate = { id: 'c1', productCode: '123', store: 'S', listedPrice: 4, refPrice: 10, discountPct: 60, currency: 'EUR', sampleSize: 5, seenOn: 'd', foundAt: 'd' };
const mkV = (p: MinerAnswer[], s: MinerAnswer[]) => ({ candidateId: 'c1', priceAnswers: p, stockAnswers: s, price: priceQuorum(p, 100), stock: stockTally(s), totalCostUsd: 0.06 });

test('decide BUY_SIMULATED when price+stock confirmed', () => {
  const d = decide(cand, mkV([ans(4), ans(4.01), ans(4)], [stk(true), stk(true)]), { tolBps: 100, minAgree: 2 });
  assert.equal(d.verdict, 'BUY_SIMULATED'); assert.ok(d.simulatedOrderId);
});
test('decide SKIP when confirmed price is normal (deal not real)', () => {
  const d = decide(cand, mkV([ans(10), ans(10.05), ans(10)], [stk(true)]), { tolBps: 100, minAgree: 2 });
  assert.equal(d.verdict, 'SKIP');
});
test('decide SKIP when out of stock', () => {
  const d = decide(cand, mkV([ans(4), ans(4), ans(4)], [stk(false), stk(false), stk(true)]), { tolBps: 100, minAgree: 2 });
  assert.equal(d.verdict, 'SKIP');
});
test('decide NEEDS_REVIEW on disagreement / too few answers / unknown stock', () => {
  assert.equal(decide(cand, mkV([ans(4), ans(9), ans(20)], [stk(true)]), { tolBps: 100, minAgree: 2 }).verdict, 'NEEDS_REVIEW');
  assert.equal(decide(cand, mkV([ans(4), ans(undefined, false)], [stk(true)]), { tolBps: 100, minAgree: 2 }).verdict, 'NEEDS_REVIEW');
  assert.equal(decide(cand, mkV([ans(4), ans(4), ans(4)], [stk(undefined)]), { tolBps: 100, minAgree: 2 }).verdict, 'NEEDS_REVIEW');
});

test('provider checkStock + host validation', () => {
  const payload = { products: [{ handle: 'cool-gpu', variants: [{ id: 111, sku: 'GPU-1', available: true }, { id: 222, sku: 'GPU-2', available: false }] }] };
  assert.equal(checkStock(payload, 'gpu-2', 'x.com')?.in_stock, false);
  assert.equal(checkStock(payload, '111', 'x.com')?.in_stock, true);
  assert.equal(checkStock(payload, 'cool-gpu', 'x.com')?.in_stock, true);
  assert.equal(checkStock(payload, 'nope', 'x.com'), null);
  assert.ok(validHost('shop.example.com')); assert.ok(!validHost('localhost')); assert.ok(!validHost('127.0.0.1')); assert.ok(!validHost('a.b/../c'));
});

test('verify end-to-end in mock mode, with spend cap', async () => {
  process.env.PAYMENT_MODE = 'mock';
  const miners = async () => ['m1', 'm2', 'm3', 'm4'].map((id) => ({ id, name: id, costUsd: 0.01 }));
  const { decision, ledger } = await verify(cand, { k: 3, tolBps: 100, maxSpendUsd: 0.1, minersFor: miners });
  assert.equal(decision.verdict, 'BUY_SIMULATED');
  assert.equal(ledger.length, 6);
  await assert.rejects(verify(cand, { k: 3, tolBps: 100, maxSpendUsd: 0.025, minersFor: miners }), /cap/);
});

import { diffWatch, marketReport } from '../lib/catalog.ts';

test('marketReport groups per country and currency and finds the spread', () => {
  const r = (id: number, price: number, country: string, currency: string, store: string): PriceRecord => ({ id, productCode: '123', price, currency, date: `2026-11-${10 + id}`, store, country });
  const rep = marketReport([r(1, 4, 'US', 'USD', 'A'), r(2, 5, 'US', 'USD', 'B'), r(3, 6, 'US', 'USD', 'A'), r(4, 3, 'FR', 'EUR', 'C'), r(5, 0, 'FR', 'EUR', 'C')]);
  assert.equal(rep.markets.length, 2);
  const us = rep.markets.find((m) => m.country === 'US')!;
  assert.equal(us.n, 3); assert.equal(us.stores, 2); assert.equal(us.median, 5);
  assert.equal(us.spreadPct, 50); assert.equal(us.cheapestStore, 'A'); assert.equal(us.latest, '2026-11-13');
  assert.equal(rep.markets.find((m) => m.country === 'FR')!.n, 1);   // the zero price is dropped
});

test('diffWatch reports appeared, resolved and changed flags', () => {
  const c = (code: string, price: number): Candidate => ({ ...cand, id: `c${code}`, productCode: code, listedPrice: price });
  const d = diffWatch([c('1', 4), c('2', 4)], [c('2', 3), c('3', 4)]);
  assert.deepEqual(d.appeared.map((x) => x.productCode), ['3']);
  assert.deepEqual(d.resolved.map((x) => x.productCode), ['1']);
  assert.deepEqual(d.changed.map((x) => [x.from, x.to]), [[4, 3]]);
});
