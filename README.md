# Price-Error Hunter

> A cheap free scan finds suspiciously low prices. Only those candidates get **paid, multi-miner verification** through Telegraph. The agent returns a decision with receipts and the real cost per verified deal.

- **Hackathon:** Telegraph Season II (Nov 1 – Dec 1, 2026)
- **Mission:** 15 Consumer Automation, Route 2 — "zero-cache commerce sniper" (bounties issue #203; Route 2 had no visible claimant on 2026-11-25)
- **Network:** Ethereum Sepolia testnet (devnode.telegraphprotocol.com). All checkout is **simulated**; no real purchase is made. Say so everywhere.

## The problem
Retailers sometimes list items at a mistaken price; the deal disappears within minutes. Bots acting on stale scrapes miss it, or act on an item that is out of stock or already corrected. Paying for verification on *every* item is wasteful.

## What it does
1. **Free scan (Stage 0):** polls public product JSON from a watchlist of stores (no keys), flags items whose price is far below a reference (e.g. `compare_at_price` or median across stores).
2. **Paid verification (Stage 1, only for flagged items):** asks several ranked miners for live price and stock via Telegraph (`LIVE_SHELF_PRICE`, `SKU_IN_STOCK`), each answer with a receipt (~$0.01/miner).
3. **Decision (Stage 2):** quorum of independent miners must agree on price (within tolerance) and stock → `BUY_SIMULATED`; disagreement → `NEEDS_REVIEW`; failed checks → `SKIP`.
4. **Evidence:** every decision stores request, miner ids, answers, receipt hashes, signal hashes, cost, and a "cost per verified deal" figure.

## Intents used
| Intent | Class | Role |
|---|---|---|
| `LIVE_SHELF_PRICE` | Deterministic | Live price of a listing |
| `SKU_IN_STOCK` | Deterministic | Real-time availability |
| `COMMERCE_PURCHASE_VERIFY` | Deterministic | Optional: verify a completed (testnet/simulated) purchase record |

(Real intent ids on the node are child intents — check `GET /engine/v1/intents/LIVE_SHELF_PRICE` → `children`. Request/response schemas must be read from the node before coding.)

## How this one project is eligible for all 3 tracks
| Track | Our entry | Evidence |
|---|---|---|
| **1. Apps & Agents** | This app: autonomous machine-to-machine purchases through Telegraph `/engine/v1/ask` (x402/escrow), then a meaningful decision | Receipts, `X-TELEGRAPH-RECEIPT`, `/engine/v1/signal/{hash}`, cost ledger, demo video |
| **2. Miners / Providers** | A small **`SKU_IN_STOCK` miner** (YAML + public endpoint) answering availability from public store product JSON; registered via anjoman.ai/dashboard/earn ($1 test-USDC bond) | Registration id, activation status at `/api/miners/{id}`, sample requests |
| **3. Evaluators** | A **truth source** (public no-auth API YAML) for the same intent, built from a *different* data path than our miner; uploaded to `/api/evalpool/submissions` (no bond) | Eval-pool submission status, YAML in repo |

Honesty rules: label our own miner's traffic as *internal testing*, never as independent adoption. Do not use the same data source for provider and truth source. Check `lexuantamle8-tech`/`zkasuran` already hold evaluator packs on some shelf-price intents — pick an intent/source not already covered.

## Run (target)
```bash
npm install
cp .env.example .env.local   # fill values
npm run dev
curl -X POST localhost:3000/api/scan    -d '{"store":"https://example-store.com"}'
curl -X POST localhost:3000/api/verify  -d '{"candidateId":"..."}'
curl localhost:3000/api/decisions
```

## Known limitations (keep updated)
- Testnet only; simulated checkout.
- Miner availability for the two intents unconfirmed at time of writing.
- Respect store ToS/robots; low request volume; public JSON only.
- API-key path is limited to 30 requests/min.

## Submission links (fill in)
- Demo video: _
- Public updates (3+ dates): _
- Anjoman app listing: _
- GitHub (bounties repo starred by): _
