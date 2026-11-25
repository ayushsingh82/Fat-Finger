import { randomUUID } from 'node:crypto';
import { privateKeyToAccount } from 'viem/accounts';

/**
 * Telegraph "escrow" payment rail (Ethereum Sepolia, eip155:11155111).
 * Flow (per docs): POST without payment -> 402 with accepts[] containing an entry
 * {scheme:'escrow', extra:{message: <template>}} -> fill placeholders -> EIP-191 personal_sign
 * -> retry SAME body with header X-PAYMENT (base64 JSON). Nonce must be fresh every attempt.
 */
export const NODE = process.env.TELEGRAPH_NODE ?? 'https://devnode.telegraphprotocol.com';

export type EscrowEntry = { scheme: string; network: string; payTo: string; extra?: { message?: string } };
export type Receipt = { receipt_hash?: string; amount_uusdc?: string; rail?: string; payer?: string; miner?: string; intent?: string };
export type EscrowResult = { status: number; body: any; receipt?: Receipt; refusal?: string; paid: boolean };

export function pickEscrow(challenge: any): EscrowEntry | null {
  return (challenge?.accepts ?? []).find((a: EscrowEntry) => a.scheme === 'escrow' && a.extra?.message) ?? null;
}

/** Pure: build the signed-message text and authorization object from the node's template. */
export function buildAuthorization(entry: EscrowEntry, from: string, nowSec: number, nonce: string) {
  const tpl = entry.extra!.message!;
  const validAfter = String(nowSec - 5);
  const validBefore = String(nowSec + 100); // node max window: 120s
  const f = from.toLowerCase();
  const message = tpl.replaceAll('{from}', f).replaceAll('{nonce}', nonce).replaceAll('{validAfter}', validAfter).replaceAll('{validBefore}', validBefore);
  const m = /Amount:\s*(\d+)\s*uUSDC/.exec(message);
  if (!m) throw new Error('escrow template has no "Amount: N uUSDC" line');
  return { message, authorization: { from: f, to: entry.payTo, value: m[1], validAfter, validBefore, nonce } };
}

export function encodePayment(entry: EscrowEntry, signature: string, authorization: object): string {
  return Buffer.from(JSON.stringify({ x402Version: 2, scheme: 'escrow', network: entry.network, payload: { signature, authorization } })).toString('base64');
}

function parseReceipt(h: Headers): Receipt | undefined {
  const raw = h.get('x-payment-response') ?? h.get('x-telegraph-receipt');
  if (!raw) return undefined;
  try { return JSON.parse(Buffer.from(raw, 'base64').toString('utf8')); } catch { return undefined; }
}

export async function escrowPost(path: string, body: object, privateKey: `0x${string}`, timeoutMs = 25000): Promise<EscrowResult> {
  const url = `${NODE}${path}`;
  const text = JSON.stringify(body);
  const headers = { 'content-type': 'application/json' };
  const first = await fetch(url, { method: 'POST', headers, body: text, signal: AbortSignal.timeout(timeoutMs) });
  const j1 = await first.json().catch(() => ({}));
  if (first.status !== 402) return { status: first.status, body: j1, receipt: parseReceipt(first.headers), paid: first.ok };
  const entry = pickEscrow(j1);
  if (!entry) return { status: 402, body: j1, refusal: 'node offered no escrow scheme', paid: false };

  const account = privateKeyToAccount(privateKey);
  const { message, authorization } = buildAuthorization(entry, account.address, Math.floor(Date.now() / 1000), randomUUID());
  const signature = await account.signMessage({ message });
  const second = await fetch(url, { method: 'POST', headers: { ...headers, 'x-payment': encodePayment(entry, signature, authorization) }, body: text, signal: AbortSignal.timeout(timeoutMs) });
  const j2 = await second.json().catch(() => ({}));
  return { status: second.status, body: j2, receipt: parseReceipt(second.headers), refusal: second.ok ? undefined : (j2?.reason ?? j2?.error), paid: second.ok };
}

export async function escrowBalance(address: string) {
  const r = await fetch(`${NODE}/v1/ledger/account/${address.toLowerCase()}`, { signal: AbortSignal.timeout(15000) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
}
