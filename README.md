# Fat-Finger

**Catch pricing mistakes before they close.** Fat-Finger scans public shelf prices for entries that look like typos, then pays several Telegraph miners to verify price and stock before it decides. Every decision keeps its evidence and its cost.

- **Event:** Telegraph Hackathon Season II
- **Mission:** 15 Consumer Automation, Route 2
- **Network:** Ethereum Sepolia testnet. Checkout is **simulated**; no real purchase is made.

## How it works

1. **Scan (free).** Compares fresh Open Prices records with each product's history and flags large drops.
2. **Verify (paid).** For flagged items only, asks a quorum of ranked miners for live price and stock. Each answer carries a receipt.
3. **Decide.** The quorum policy returns a verdict:

| Verdict | Meaning |
|---|---|
| `BUY_SIMULATED` | Price and stock confirmed by at least two miners |
| `NEEDS_REVIEW` | Miners disagree on price or stock |
| `SKIP` | Too few valid answers, a hard error, or the price is not real |

4. **Record.** Each decision stores miner answers, receipt hashes, cost and reasons. The ledger reports cost per verified deal.

Spend is capped per candidate (`MAX_SPEND_USD`) and per day (`DAILY_LIMIT_USD`); the agent refuses before paying if a cap would be exceeded.

## Application

| Page | Purpose |
|---|---|
| `/` | Overview, live stats and pipeline |
| `/candidates` | Run a scan, verify a candidate |
| `/decisions` | Decisions with reasons and miner answers |
| `/ledger` | Every paid answer and total cost |

## API

| Route | Method | Description |
|---|---|---|
| `/api/scan` | POST | Scan for candidates. Body: `{ size, minDiscountPct, maxCandidates }` |
| `/api/verify` | POST | Verify one candidate. Body: `{ candidateId }` |
| `/api/run` | POST | Scan, verify the top N and decide under a budget |
| `/api/decisions` | GET | All decisions |
| `/api/ledger` | GET | Cost ledger and cost per verified deal |
| `/api/miner/sku-in-stock` | POST | Provider endpoint (miner track) |
| `/api/health` | GET | Config check, no secrets |

## Getting started

Requires Node.js 20+.

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

```bash
curl -X POST localhost:3000/api/scan -H 'content-type: application/json' -d '{"size":100,"minDiscountPct":50}'
curl -X POST localhost:3000/api/verify -H 'content-type: application/json' -d '{"candidateId":"<id>"}'
curl localhost:3000/api/decisions
```

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PAYMENT_MODE` | `mock` | `mock`, `escrow` or `apikey` |
| `TELEGRAPH_NODE` | devnode URL | Telegraph node |
| `ANJOMAN_API_KEY` | empty | Required for `apikey` mode |
| `AGENT_PRIVATE_KEY` | empty | Throwaway testnet key for `escrow` mode |
| `MAX_SPEND_USD` | `0.10` | Cap per candidate |
| `DAILY_LIMIT_USD` | `2` | Daily cap |
| `QUORUM_K` | `3` | Miners asked per question |
| `TOL_BPS` | `100` | Price agreement tolerance (basis points) |

## Scripts

```bash
npm test      # unit tests (scan, quorum, decision, provider, escrow)
npm run lint
npm run build
```

## Project structure

```
app/            Next.js App Router: pages and API routes
components/     UI components
lib/            scan, quorum, decision, verification, escrow rail, Telegraph client
scripts/        escrow funding script
test/           unit tests
miner.yaml      provider manifest
```

## Limitations

- Testnet only; checkout is simulated.
- Uses public, low-volume data. Respect each source's terms of service.
- The API-key path is limited to 30 requests per minute.

See also `PLAN.md` and `ARCHITECTURE.md`.
