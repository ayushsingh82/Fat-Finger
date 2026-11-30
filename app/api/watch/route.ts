import { diffWatch, type WatchDiff } from '@/lib/catalog';
import { scan } from '@/lib/scan';
import { loadJson, saveJson } from '@/lib/store';
import type { Candidate } from '@/lib/types';

type Snapshot = { at: string; scanned: number; candidates: Candidate[]; diff: WatchDiff | null };

/** Latest catalogue watch result: what is newly flagged, what is no longer flagged, what moved. */
export async function GET() {
  const s = await loadJson<Snapshot | null>('watch.json', null);
  return s ? Response.json(s) : Response.json({ error: 'no watch run yet; POST /api/watch' }, { status: 404 });
}

/** Free re-scan, compared with the previous watch run. Never pays a miner. */
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { size?: number; minDiscountPct?: number; maxCandidates?: number };
  try {
    const prev = await loadJson<Snapshot | null>('watch.json', null);
    const out = await scan({ size: Math.min(b.size ?? 100, 200), minDiscountPct: b.minDiscountPct, maxCandidates: b.maxCandidates ?? 10 });
    const snap: Snapshot = { at: new Date().toISOString(), scanned: out.scanned, candidates: out.candidates, diff: prev ? diffWatch(prev.candidates, out.candidates) : null };
    await saveJson('watch.json', snap);
    return Response.json(snap);
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
