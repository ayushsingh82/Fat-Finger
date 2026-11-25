import { scan } from '@/lib/scan';
import { append } from '@/lib/store';
export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { size?: number; minDiscountPct?: number; maxCandidates?: number };
  try {
    const out = await scan({ size: Math.min(b.size ?? 100, 200), minDiscountPct: b.minDiscountPct, maxCandidates: b.maxCandidates });
    await append('candidates.json', out.candidates);
    return Response.json(out);
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
