import { loadJson, append } from '@/lib/store';
import { SpendCap, verify } from '@/lib/verify';
import type { Candidate } from '@/lib/types';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => ({}))) as { candidateId?: string };
  const cands = await loadJson<Candidate[]>('candidates.json', []);
  const c = cands.find((x) => x.id === b.candidateId);
  if (!c) return Response.json({ error: 'unknown candidateId; POST /api/scan first' }, { status: 404 });
  try {
    const { decision, ledger } = await verify(c, { k: Number(process.env.QUORUM_K ?? 3), tolBps: Number(process.env.TOL_BPS ?? 100), maxSpendUsd: Number(process.env.MAX_SPEND_USD ?? 0.1) });
    await append('decisions.json', [decision]); await append('ledger.json', ledger);
    return Response.json(decision);
  } catch (e) {
    return Response.json({ error: String((e as Error).message) }, { status: e instanceof SpendCap ? 402 : 500 });
  }
}
