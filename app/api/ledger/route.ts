import { loadJson } from '@/lib/store';
import type { Decision, LedgerEntry } from '@/lib/types';
export async function GET() {
  const l = await loadJson<LedgerEntry[]>('ledger.json', []);
  const d = await loadJson<Decision[]>('decisions.json', []);
  const spent = l.reduce((s, e) => s + e.costUsd, 0);
  const buys = d.filter((x) => x.verdict === 'BUY_SIMULATED').length;
  return Response.json({ entries: l, totalSpentUsd: spent, verifiedDeals: buys, costPerVerifiedDealUsd: buys ? spent / buys : null });
}
