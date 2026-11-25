# ARCHITECTURE — Price-Error Hunter

Next.js (App Router, TS). **No UI work.** Everything is API routes + `lib/` modules + JSON-file store (no DB) so reviewers can reproduce quickly.

## Flow
```
watchlist ─► Stage 0 scan (free, public JSON) ─► Candidate[] (anomalous)
                                             │
                                             ▼
                           Stage 1 verify (paid via Telegraph)
                 ask K miners: LIVE_SHELF_PRICE + SKU_IN_STOCK
                                             │  receipts, signal hashes
                                             ▼
                           Stage 2 decide (quorum policy)
                        BUY_SIMULATED | NEEDS_REVIEW | SKIP
                                             │
                                             ▼
                      Evidence record + CostLedger (JSON file)
```

## Modules (`lib/`)
| File | Responsibility |
|---|---|
| `telegraph.ts` | x402/escrow payment, `ask(intent, params)`, `askMiner(minerId, …)`, list miners, parse `X-TELEGRAPH-RECEIPT`, verify `/engine/v1/signal/{hash}`; enforces `MAX_SPEND_USD` |
| `scan.ts` | Fetch store product JSON, compute anomaly score |
| `quorum.ts` | Pure function: answers[] → agreement result (price within `TOL_BPS`, stock boolean) |
| `decide.ts` | Pure function: verification → Decision |
| `store.ts` | Append-only JSON files in `data/` (candidates, verifications, ledger) |
| `types.ts` | Types below |

## Data structures (`types.ts`)
```ts
type Candidate = { id: string; store: string; sku: string; url: string;
  listedPrice: number; refPrice: number; discountPct: number; foundAt: string };

type MinerAnswer = { minerId: string; intent: string; ok: boolean;
  price?: number; inStock?: boolean; costUsd: number; receiptHash?: string;
  signalHash?: string; durationMs: number; error?: string };

type Verification = { candidateId: string; answers: MinerAnswer[];
  quorum: { agreedPrice?: number; agreedStock?: boolean; agreeing: number; asked: number };
  totalCostUsd: number };

type Decision = { candidateId: string; verdict: 'BUY_SIMULATED'|'NEEDS_REVIEW'|'SKIP';
  reasons: string[]; evidence: Verification; simulatedOrderId?: string; decidedAt: string };

type LedgerEntry = { ts: string; candidateId: string; minerId: string;
  intent: string; costUsd: number; receiptHash: string; network: 'sepolia' };
```

## API routes (`app/api/...`)
| Route | Method | Does |
|---|---|---|
| `/api/scan` | POST `{store}` | Stage 0; stores & returns Candidates |
| `/api/verify` | POST `{candidateId}` | Stage 1+2; pays miners; returns Decision |
| `/api/decisions` | GET | List decisions + totals |
| `/api/ledger` | GET | Cost ledger, cost per verified deal |
| `/api/miner/sku-in-stock` | POST | **Our Provider endpoint** (Track 2) |
| `/api/health` | GET | Config sanity (no secrets) |

## Decision policy
- Ask K=3 miners per intent (config). Need ≥2 agreeing on price within `TOL_BPS` AND ≥2 agreeing in-stock → `BUY_SIMULATED`.
- Price agrees but stock splits, or miners disagree → `NEEDS_REVIEW`.
- <2 valid answers, any hard error, or price above threshold → `SKIP`.
- Spend caps: per-candidate `MAX_SPEND_USD`, daily `DAILY_LIMIT_USD`; refuse before paying if exceeded.

## Failure cases to demo/test
1. Miner timeout → counted as no answer, still paid? (check receipts/escrow credit rules) 
2. `400 invalid_params` (free) → fix params, no charge.
3. `503 no_compatible_miner` → SKIP with reason.
4. Miners disagree on price → NEEDS_REVIEW.
5. Budget exceeded → refuse pre-payment.
6. Item sold out between scan and verify → SKIP.

## Config (`.env.local`)
```
TELEGRAPH_NODE=https://devnode.telegraphprotocol.com
PAYMENT_MODE=escrow|x402|apikey
AGENT_PRIVATE_KEY=0x...   # throwaway testnet key only
MAX_SPEND_USD=0.10
DAILY_LIMIT_USD=2
QUORUM_K=3
TOL_BPS=100
```
Never commit keys. `.env*` is already gitignored by Next.js.

## Provider (Track 2) and Evaluator (Track 3)
- **Provider:** `/api/miner/sku-in-stock` + `miner.yaml` (version "1", kind miner, slug, base_url, endpoints with path/external_path/method/description/intents, `semantics.supported_intents`). Validate at anjoman.ai/dashboard/earn, register, wait ~10–15 min, check `/api/miners/{id}`.
- **Evaluator:** `truth-source.yaml` (auth none, https public base_url, ≤32 endpoints, lists the intent). Row: `{"label_kind":"truth_source","source":"<yaml>"}`; POST `/api/evalpool/submissions?intent_id=...&submitter=...` with EIP-191 signature headers.
