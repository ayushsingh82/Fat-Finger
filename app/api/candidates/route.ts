import { loadJson } from '@/lib/store';
import type { Candidate } from '@/lib/types';
export async function GET() {
  const c = await loadJson<Candidate[]>('candidates.json', []);
  return Response.json({ count: c.length, candidates: c });
}
