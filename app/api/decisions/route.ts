import { loadJson } from '@/lib/store';
import type { Decision } from '@/lib/types';
export async function GET() {
  const d = await loadJson<Decision[]>('decisions.json', []);
  return Response.json({ count: d.length, decisions: d });
}
