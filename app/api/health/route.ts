import { mode } from '@/lib/telegraph';
export async function GET() {
  return Response.json({ ok: true, mode: mode(), hasApiKey: Boolean(process.env.ANJOMAN_API_KEY), maxSpendUsd: Number(process.env.MAX_SPEND_USD ?? 0.1) });
}
