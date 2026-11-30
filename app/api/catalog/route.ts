import { marketReport } from '@/lib/catalog';
import { fetchHistory } from '@/lib/scan';

/** Free (no paid miners): shelf prices for one barcode, summarised per country and currency. GET /api/catalog?code=<barcode> */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get('code')?.replace(/\D/g, '');
  if (!code || code.length < 8 || code.length > 14) return Response.json({ error: 'code must be a barcode of 8 to 14 digits' }, { status: 400 });
  try { return Response.json(marketReport(await fetchHistory(code, 100))); }
  catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
