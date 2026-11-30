// Fat-Finger MCP server (stdio). Free scanning and market tools, plus one paid verification that needs explicit consent.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { diffWatch, marketReport } from '../lib/catalog.ts';
import { fetchHistory, scan } from '../lib/scan.ts';
import { append, loadJson, saveJson } from '../lib/store.ts';
import { mode } from '../lib/telegraph.ts';
import type { Candidate, Decision } from '../lib/types.ts';
import { SpendCap, verify } from '../lib/verify.ts';

const text = (o: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(o, null, 2) }] });
const fail = (m: string) => ({ isError: true, content: [{ type: 'text' as const, text: m }] });

const server = new McpServer({ name: 'fat-finger', version: '0.1.0' });

server.registerTool('scan_prices', {
  description: 'Free. Scan fresh public shelf prices (Open Prices) and flag ones far below the product\'s own history. Saves the candidates so verify_candidate can use them.',
  inputSchema: { size: z.number().int().min(10).max(200).default(100), min_discount_pct: z.number().min(1).max(99).default(40), max_candidates: z.number().int().min(1).max(20).default(10) },
}, async ({ size, min_discount_pct, max_candidates }) => {
  try {
    const out = await scan({ size, minDiscountPct: min_discount_pct, maxCandidates: max_candidates });
    const known = new Set((await loadJson<Candidate[]>('candidates.json', [])).map((c) => c.id));
    await append('candidates.json', out.candidates.filter((c) => !known.has(c.id)));
    return text(out);
  } catch (e) { return fail((e as Error).message); }
});

server.registerTool('market_report', {
  description: 'Free. One product\'s shelf prices per country and currency: count, stores, low, median, high, spread and cheapest store. Currencies are never converted.',
  inputSchema: { barcode: z.string().regex(/^\d{8,14}$/) },
}, async ({ barcode }) => {
  try { return text(marketReport(await fetchHistory(barcode, 100))); } catch (e) { return fail((e as Error).message); }
});

server.registerTool('catalogue_watch', {
  description: 'Free. Re-scan and report what is newly flagged, no longer flagged, or moved in price since the previous watch run.',
  inputSchema: { size: z.number().int().min(10).max(200).default(100), min_discount_pct: z.number().min(1).max(99).default(15) },
}, async ({ size, min_discount_pct }) => {
  try {
    type Snap = { at: string; candidates: Candidate[] };
    const prev = await loadJson<Snap | null>('watch.json', null);
    const out = await scan({ size, minDiscountPct: min_discount_pct, maxCandidates: 10 });
    const snap = { at: new Date().toISOString(), scanned: out.scanned, candidates: out.candidates, diff: prev ? diffWatch(prev.candidates, out.candidates) : null };
    await saveJson('watch.json', snap);
    return text(snap);
  } catch (e) { return fail((e as Error).message); }
});

server.registerTool('list_decisions', {
  description: 'Free. Verdicts so far (BUY_SIMULATED, NEEDS_REVIEW, SKIP) with reasons, answers and cost.',
  inputSchema: {},
}, async () => text(await loadJson<Decision[]>('decisions.json', [])));

server.registerTool('verify_candidate', {
  description: 'PAID. Asks a quorum of Telegraph miners to confirm price and stock for one candidate from scan_prices. Spends real testnet money, capped by MAX_SPEND_USD (default 0.10), so it refuses unless confirm_spend is true. Checkout is always simulated.',
  inputSchema: { candidate_id: z.string(), confirm_spend: z.boolean().describe('Must be true. Set it only if the user agreed to this spend.') },
}, async ({ candidate_id, confirm_spend }) => {
  if (!confirm_spend) return fail('Refused: set confirm_spend=true only after the user agrees to the spend.');
  const c = (await loadJson<Candidate[]>('candidates.json', [])).find((x) => x.id === candidate_id);
  if (!c) return fail('Unknown candidate_id. Run scan_prices first.');
  try {
    const { decision, ledger } = await verify(c, { k: Number(process.env.QUORUM_K ?? 3), tolBps: Number(process.env.TOL_BPS ?? 100), maxSpendUsd: Number(process.env.MAX_SPEND_USD ?? 0.1) });
    await append('decisions.json', [decision]); await append('ledger.json', ledger);
    return text({ mode: mode(), ...decision });
  } catch (e) { return fail(e instanceof SpendCap ? `Stopped at the spend cap: ${e.message}` : (e as Error).message); }
});

await server.connect(new StdioServerTransport());
