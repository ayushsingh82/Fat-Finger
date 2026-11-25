import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAuthorization, encodePayment, pickEscrow } from '../lib/escrow.ts';

const tpl = 'Telegraph Escrow Payment\n\nWallet: {from}\nPay To: 0x72a70e949362670bf8bcead24efc5b8f950aa08b\nNetwork: eip155:11155111\nAmount: 10000 uUSDC\nResource: /v1/ask/31001\nNonce: {nonce}\nValid After: {validAfter}\nValid Before: {validBefore}';
const challenge = { accepts: [{ scheme: 'exact', network: 'eip155:84532', payTo: '0xaaa' }, { scheme: 'escrow', network: 'eip155:11155111', payTo: '0x72a70e949362670bf8bcead24efc5b8f950aa08b', extra: { message: tpl } }] };

test('pickEscrow finds the escrow entry', () => {
  assert.equal(pickEscrow(challenge)?.scheme, 'escrow');
  assert.equal(pickEscrow({ accepts: [{ scheme: 'exact' }] }), null);
});
test('buildAuthorization fills placeholders, lowercases wallet, parses amount, 105s window', () => {
  const e = pickEscrow(challenge)!;
  const { message, authorization: a } = buildAuthorization(e, '0xABCDEF0000000000000000000000000000000001', 1_000_000, 'n-1');
  assert.ok(message.includes('Wallet: 0xabcdef0000000000000000000000000000000001'));
  assert.ok(message.includes('Nonce: n-1') && message.includes('Valid After: 999995') && message.includes('Valid Before: 1000100'));
  assert.ok(!message.includes('{'));
  assert.equal(a.value, '10000'); assert.equal(a.to, e.payTo);
  assert.ok(Number(a.validBefore) - Number(a.validAfter) <= 120);
});
test('encodePayment is base64 JSON with escrow shape', () => {
  const e = pickEscrow(challenge)!;
  const { authorization } = buildAuthorization(e, '0x1', 1000, 'n');
  const j = JSON.parse(Buffer.from(encodePayment(e, '0xsig', authorization), 'base64').toString());
  assert.equal(j.x402Version, 2); assert.equal(j.scheme, 'escrow'); assert.equal(j.network, 'eip155:11155111');
  assert.equal(j.payload.signature, '0xsig'); assert.equal(j.payload.authorization.nonce, 'n');
});
test('buildAuthorization rejects template without an amount', () => {
  assert.throws(() => buildAuthorization({ scheme: 'escrow', network: 'n', payTo: 'p', extra: { message: 'no amount {from} {nonce} {validAfter} {validBefore}' } }, '0x1', 1, 'n'), /Amount/);
});
