import { scan } from '@/lib/scan';
import { append, loadJson } from '@/lib/store';
import type { Candidate } from '@/lib/types';

type Out = { scanned: number; candidates: Candidate[] };
const TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { at: number; out: Out }>();   // per server instance

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { size?: number; minDiscountPct?: number; maxCandidates?: number; fresh?: boolean };
  const opts = { size: Math.min(b.size ?? 100, 200), minDiscountPct: b.minDiscountPct, maxCandidates: b.maxCandidates };
  const key = JSON.stringify(opts);
  const hit = cache.get(key);
  if (hit && !b.fresh && Date.now() - hit.at < TTL_MS) return Response.json({ ...hit.out, cached: true });
  try {
    const out = await scan(opts);
    const known = new Set((await loadJson<Candidate[]>('candidates.json', [])).map((c) => c.id));
    await append('candidates.json', out.candidates.filter((c) => !known.has(c.id)));
    cache.set(key, { at: Date.now(), out });
    return Response.json(out);
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
