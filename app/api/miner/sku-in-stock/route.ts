import { lookup } from '@/lib/provider';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const sku = u.searchParams.get('sku'); const retailer = u.searchParams.get('retailer');
  if (!sku || !retailer) return Response.json({ error: 'sku and retailer required' }, { status: 400 });
  try {
    const a = await lookup(sku, retailer);
    return a ? Response.json(a) : Response.json({ error: 'not found at retailer' }, { status: 404 });
  } catch (e) { return Response.json({ error: String((e as Error).message) }, { status: 502 }); }
}
