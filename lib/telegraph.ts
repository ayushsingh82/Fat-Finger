import { escrowPost } from './escrow.ts';
import type { Miner } from './types.ts';

const NODE = process.env.TELEGRAPH_NODE ?? 'https://devnode.telegraphprotocol.com';
const BACKEND = process.env.TELEGRAPH_BACKEND ?? 'https://backend.telegraphprotocol.com';
export type Mode = 'mock' | 'apikey' | 'escrow';
// An API key means real paid calls; with no key it stays in mock mode (fake answers, no spend).
export const mode = (): Mode => ((process.env.PAYMENT_MODE as Mode) || (process.env.ANJOMAN_API_KEY ? 'apikey' : 'mock'));

export type Raw = { ok: boolean; result?: unknown; costUsd: number; receiptHash?: string; durationMs: number; error?: string };

export async function fetchRanks(intent: string): Promise<Map<string, { rank: number; score: number }>> {
  const out = new Map<string, { rank: number; score: number }>();
  try {
    const r = await fetch(`${NODE}/api/miners?intent=${intent}&limit=200`, { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return out;
    const arr = (await r.json()) as Array<{ id: string | number; scores?: Array<{ intent_id: string; rank: number; score: number }> }>;
    for (const m of Array.isArray(arr) ? arr : []) {
      const sc = (m.scores ?? []).find((x) => x.intent_id === intent);
      if (sc) out.set(String(m.id), { rank: sc.rank, score: sc.score });
    }
  } catch { /* ranking is best-effort */ }
  return out;
}

/** Miners for an intent, best-ranked first; MINER_PREFER (regex on name) pulls matches to the front of equal ranks. */
export async function listMiners(intent: string): Promise<Miner[]> {
  const r = await fetch(`${NODE}/engine/v1/intents/${intent}/miners`, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`listMiners ${intent}: HTTP ${r.status}`);
  const j = (await r.json()) as { miners?: Array<Record<string, unknown>> };
  const ranks = await fetchRanks(intent);
  const prefer = process.env.MINER_PREFER ? new RegExp(process.env.MINER_PREFER, 'i') : null;
  // Miners the node says have "no declared field" for our params get a 503 no_compatible_miner; drop them.
  const usable = (m: Record<string, unknown>) => m.compatible !== false && !/no declared field/i.test(String(m.compatibility_reason ?? ''));
  const all = (j.miners ?? []).filter(usable).map((m) => ({
    id: String(m.id), name: String(m.name ?? m.slug ?? m.id), costUsd: Number(m.cost_per_call ?? 0) || 0,
    rank: ranks.get(String(m.id))?.rank, score: ranks.get(String(m.id))?.score,
  }));
  const byRank = [...all].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  return prefer ? [...byRank.filter((m) => prefer.test(m.name)), ...byRank.filter((m) => !prefer.test(m.name))] : byRank;
}

function walk(o: unknown, field: string, seen = new Set<unknown>()): unknown {
  if (!o || typeof o !== 'object' || seen.has(o)) return undefined;
  seen.add(o);
  const rec = o as Record<string, unknown>;
  if (field in rec) return rec[field];
  for (const v of Object.values(rec)) { const x = walk(v, field, seen); if (x !== undefined) return x; }
  return undefined;
}
export function extractNumber(result: unknown, field: string): number | undefined {
  const v = walk(result, field); const n = Number(v);
  return v === undefined || v === null || v === '' || !Number.isFinite(n) ? undefined : n;
}
export function extractBool(result: unknown, field: string): boolean | undefined {
  const v = walk(result, field);
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') {
    if (['true', 'yes', 'in stock', 'in_stock', 'available', '1'].includes(v.toLowerCase())) return true;
    if (['false', 'no', '0', 'out of stock', 'out_of_stock', 'unavailable', 'sold out'].includes(v.toLowerCase())) return false;
  }
  return undefined;
}

/** Paid direct ask: POST {BACKEND}/engine/ask/{minerId} with Bearer API key. Never throws. */
export async function askMiner(miner: Miner, intent: string, params: Record<string, unknown>, mock?: (m: Miner) => unknown): Promise<Raw> {
  const t0 = Date.now();
  try {
    if (mode() === 'mock') {
      if (!mock) throw new Error('no mock for this call');
      return { ok: true, result: mock(miner), costUsd: miner.costUsd || 0.01, receiptHash: `mock-${miner.id}`, durationMs: 1 };
    }
    if (mode() === 'escrow') {
      const pk = process.env.AGENT_PRIVATE_KEY as `0x${string}` | undefined;
      if (!pk) throw new Error('AGENT_PRIVATE_KEY not set');
      const e = await escrowPost(`/engine/v1/ask/${miner.id}`, { intent, params }, pk, Number(process.env.ASK_TIMEOUT_MS ?? 25000));
      if (!e.paid) throw new Error(`HTTP ${e.status}: ${String(e.refusal ?? JSON.stringify(e.body)).slice(0, 200)}`);
      return { ok: true, result: e.body?.result ?? e.body, costUsd: Number(e.receipt?.amount_uusdc ?? 0) / 1e6 || Number(e.body?.cost_usd ?? 0) || miner.costUsd, receiptHash: e.receipt?.receipt_hash, durationMs: Date.now() - t0 };
    }
    const key = process.env.ANJOMAN_API_KEY;
    if (!key) throw new Error('ANJOMAN_API_KEY not set');
    const r = await fetch(`${BACKEND}/engine/ask/${miner.id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ intent, params }),
      signal: AbortSignal.timeout(Number(process.env.ASK_TIMEOUT_MS ?? 20000)),
    });
    const body = (await r.json().catch(() => ({}))) as Record<string, any>;
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${JSON.stringify(body).slice(0, 200)}`);
    const rc = body.receipt ?? {};
    return { ok: true, result: body.result, costUsd: Number(rc.amount_uusdc ?? 0) / 1e6 || miner.costUsd, receiptHash: rc.receipt_hash, durationMs: Date.now() - t0 };
  } catch (e) {
    return { ok: false, costUsd: 0, durationMs: Date.now() - t0, error: String((e as Error).message) };
  }
}
