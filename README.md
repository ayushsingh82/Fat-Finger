<div align="center">

# Fat-Finger

**Catch pricing mistakes before they close.**

Fat-Finger flags shelf prices that look like typos, pays a quorum of independent Telegraph miners to confirm price and stock, and only then decides. Every verdict keeps its evidence, its receipts and its cost.

![Network](https://img.shields.io/badge/Ethereum-Sepolia%20testnet-0000FF)
![Framework](https://img.shields.io/badge/Next.js-App%20Router-111111)
![Language](https://img.shields.io/badge/TypeScript-strict-363636)
![Tests](https://img.shields.io/badge/tests-15%20passing-0F9D63)
![Track](https://img.shields.io/badge/Telegraph%20Season%20II-Mission%2015%20Consumer%20Automation-0000FF)

[Demo video](https://youtu.be/fJFj97xkECA) · [Hackathon rules](https://hackathon.telegraphprotocol.com/rules) · [Mission issue #203](https://github.com/telegraphprotocol/bounties/issues/203) · [Anjoman](https://anjoman.ai)

</div>

---

## Demo video

[![Fat-Finger demo video](https://img.youtube.com/vi/fJFj97xkECA/hqdefault.jpg)](https://youtu.be/fJFj97xkECA)

Watch on YouTube: https://youtu.be/fJFj97xkECA

---

## Why Fat-Finger

Deal alerts and checkout bots usually trust a single price source. When that price is a typo, or the item is not actually in stock, the agent acts on bad data.

| Problem | Fat-Finger's answer |
|---|---|
| Is this price a real deal or a typo? | A free scan flags large drops against each product's own history. Only flagged items go further. |
| Can one source be trusted? | A **quorum** of independent miners is asked for the price and the stock. Two must agree. |
| What if miners disagree or cannot answer? | The verdict is `NEEDS_REVIEW`. The agent never buys on an unconfirmed item. |
| How much did the check cost? | Every paid answer has a **receipt hash** and a cost in the ledger. Spend is capped before paying. |

Checkout is **simulated**. Nothing is bought.

## How it works

### System overview

```mermaid
flowchart LR
    subgraph Free["Free scan"]
        OP["Open Prices<br/>public shelf prices"]
        SC["scan.ts<br/>flag large drops vs history"]
    end

    subgraph App["Fat-Finger (Next.js)"]
        VER["verify.ts<br/>ask price and stock quorum"]
        DEC["decide.ts<br/>verdict rules"]
        CAP["Spend caps<br/>per candidate and per run"]
        STORE["store.ts<br/>candidates, decisions, ledger"]
        UI["Feed, candidates,<br/>decisions, ledger"]
    end

    subgraph TG["Telegraph network (Sepolia)"]
        NODE["Telegraph node<br/>ranked miners per intent"]
        MP["Price miners<br/>LIVE_SHELF_PRICE_GENERAL"]
        MS["Stock miners<br/>SKU_IN_STOCK_GENERAL"]
    end

    OP --> SC --> STORE
    STORE --> VER
    CAP --> VER
    VER -->|"paid ask + receipt"| NODE
    NODE --> MP
    NODE --> MS
    VER --> DEC --> STORE
    STORE --> UI
```

### One verification, step by step

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant F as Fat-Finger
    participant N as Telegraph node
    participant M as Miners

    U->>F: Verify candidate
    F->>F: Check per-candidate cap
    F->>N: List ranked miners for LIVE_SHELF_PRICE_GENERAL
    N-->>F: Miners, skipping ones that cannot take our params
    loop up to QUORUM_K miners
        F->>M: Paid ask (product, store)
        M-->>F: Price + receipt hash
    end
    F->>N: List ranked miners for SKU_IN_STOCK_GENERAL
    loop up to QUORUM_K miners
        F->>M: Paid ask (sku, retailer)
        M-->>F: In stock or not + receipt hash
    end
    F->>F: Apply decision rules
    F-->>U: Verdict, reasons, answers, cost
```

### How a verdict is reached

```mermaid
flowchart TD
    A["Price and stock answers"] --> B{"At least 2 valid<br/>price answers?"}
    B -- no --> R1["NEEDS_REVIEW<br/>too few answers"]
    B -- yes --> C{"2 or more agree<br/>within tolerance?"}
    C -- no --> R2["NEEDS_REVIEW<br/>miners disagree"]
    C -- yes --> D{"Agreed price matches<br/>the low listing?"}
    D -- no --> S1["SKIP<br/>low price not confirmed"]
    D -- yes --> E{"Stock says<br/>unavailable?"}
    E -- yes --> S2["SKIP<br/>out of stock"]
    E -- no --> F{"At least one miner<br/>confirmed stock?"}
    F -- no --> R3["NEEDS_REVIEW<br/>stock unknown"]
    F -- yes --> OK["BUY_SIMULATED"]
```

| Verdict | Meaning |
|---|---|
| `BUY_SIMULATED` | Price confirmed by at least two miners, and at least one confirmed stock |
| `NEEDS_REVIEW` | Too few answers, miners disagree, or stock could not be confirmed |
| `SKIP` | The low price was not confirmed, or stock says unavailable |

## Evidence from real paid runs

Real calls on Sepolia testnet through the Anjoman API, not mock mode. Each answer cost 1 cent and has a receipt hash in the ledger.

| Item | Result |
|---|---|
| Product | Target ice cream, listed at 5.19 against a usual 6.59 (-21%) |
| Price check | Two miners (MetricWire Live Shelf Price, MetricWire Source-Linked Shelf) both returned **5.19** |
| Stock check | **No miner confirmed stock.** The one store-aware miner could not find the barcode at the store |
| Verdict | `NEEDS_REVIEW` (price confirmed, stock unconfirmed) |
| Paid answers so far | 5, for **$0.05** in total |

### What the network taught us

- Most miners listed as compatible for these intents return `503 no_compatible_miner` for our parameters ("no declared field"). Fat-Finger now skips them, which is what made the price quorum work.
- Most stock miners read barcode databases (Open Food Facts and similar), not live retail inventory. Expect `NEEDS_REVIEW` often. We report it honestly instead of guessing.
- One stock miner wants a store **domain** (`target.com`), not a name. Fat-Finger maps common retailers to their domain for the stock query only.

## Use cases covered

Fat-Finger is built for **Mission 15, Consumer Automation (#203)**. It also covers part of Season II commercial use case **#35, International Merchant & Product Intelligence** (ByteDance):

| What #35 asks for | What Fat-Finger does |
|---|---|
| Investigate competitor pricing across countries and marketplaces | `/markets` shows one product's shelf prices per country and currency: count, stores, low, median, high, spread and cheapest store. Currencies are never converted |
| Continuously monitor changes affecting an existing catalogue | `POST /api/watch` re-scans and reports what is newly flagged, no longer flagged, or moved in price since the previous scan |
| Check commercial claims | A flagged price can still be sent to the paid miner quorum, with receipts, before anything acts on it |

Both new features are free and never pay a miner. Data is the public Open Prices dataset.

Honest limits: **no ByteDance integration.** The brief also asks for ByteDance models to write listings, images and promotional content. Fat-Finger does not generate content. It covers the pricing intelligence and monitoring part only. Open Prices is crowd-sourced and uneven by country, so many products have prices in only one market.

## MCP server

`mcp/server.ts` is a stdio [MCP](https://modelcontextprotocol.io) server, so an agent (Claude Desktop, Claude Code and others) can use Fat-Finger directly.

| Tool | Cost | What it does |
|---|---|---|
| `scan_prices` | free | Flag shelf prices far below the product's own history |
| `market_report` | free | One product's prices per country and currency |
| `catalogue_watch` | free | What is newly flagged, resolved or moved since the previous scan |
| `list_decisions` | free | Verdicts so far, with reasons and cost |
| `verify_candidate` | **paid** | Asks a miner quorum to confirm price and stock. **Refuses unless `confirm_spend` is true.** Capped by `MAX_SPEND_USD` (default 0.10). Checkout is always simulated |

```bash
npm run mcp      # starts the server on stdio; reads .env.local if present
```

```json
{ "mcpServers": { "fat-finger": { "command": "npm", "args": ["run", "mcp", "--silent"], "cwd": "/path/to/fat-finger" } } }
```

Without an `ANJOMAN_API_KEY` it runs in `mock` mode: no payments, fake answers. The free tools never spend.

## Application

| Page | Purpose |
|---|---|
| `/` | Overview, live stats and how it works |
| `/markets` | Compare one product's prices per country, and re-scan a catalogue to see what changed |
| `/feed` | Full-screen swipe feed. One flagged price per card. Tap, or swipe right, to verify |
| `/candidates` | Run a scan with your own settings and verify any candidate |
| `/decisions` | One card per product: verdict, reason, price and stock checks, cost, earlier attempts |
| `/ledger` | Every paid answer, its receipt hash, and total cost |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev          # http://localhost:3000
```

It runs out of the box in `mock` mode, which makes no payments and returns fake answers (clearly not evidence). For real paid calls set `PAYMENT_MODE=apikey` and an `ANJOMAN_API_KEY`, or use `escrow` (see below).

### Try it

```bash
# 1. Free scan for typo-like drops (a lower minDiscountPct finds more)
curl -X POST localhost:3000/api/scan -H 'content-type: application/json' \
  -d '{"size":200,"minDiscountPct":12,"maxCandidates":3}'

# 2. Paid verification of one candidate (capped at MAX_SPEND_USD)
curl -X POST localhost:3000/api/verify -H 'content-type: application/json' \
  -d '{"candidateId":"<id from the scan>"}'

# 3. Inspect the results
curl localhost:3000/api/decisions
curl localhost:3000/api/ledger
```

## API

| Method | Path | Description |
|---|---|---|
| POST | `/api/scan` | Scan for candidates. Body: `{ size, minDiscountPct, maxCandidates }` |
| POST | `/api/verify` | Verify one candidate. Body: `{ candidateId }` |
| POST | `/api/run` | Scan, verify the top N, and decide, within a budget |
| GET | `/api/catalog?code=<barcode>` | Free. One product's prices per country and currency |
| POST | `/api/watch` | Free. Re-scan and report what changed since the previous watch run |
| GET | `/api/watch` | Latest watch result |
| GET | `/api/candidates` | All scanned candidates |
| GET | `/api/decisions` | All decisions |
| GET | `/api/ledger` | Paid answers, receipts, total and cost per verified deal |
| GET | `/api/health` | Mode and caps. No secrets |
| POST | `/api/miner/sku-in-stock` | Provider endpoint: stock check for a public Shopify store |

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PAYMENT_MODE` | auto | `mock`, `apikey` or `escrow`. If unset: `apikey` when `ANJOMAN_API_KEY` is set, otherwise `mock` |
| `TELEGRAPH_NODE` | devnode URL | Telegraph node |
| `ANJOMAN_API_KEY` | empty | Required for `apikey` mode |
| `AGENT_PRIVATE_KEY` | empty | Throwaway testnet key, `escrow` mode only |
| `MAX_SPEND_USD` | `0.10` | Cap per candidate. The agent refuses before paying past it |
| `DAILY_LIMIT_USD` | `2` | Upper limit for the budget of one `/api/run` call |
| `QUORUM_K` | `3` | Miners asked per question |
| `TOL_BPS` | `100` | Price agreement tolerance in basis points |
| `MINER_PREFER` | unset | Optional regex on miner names to try first |

The Anjoman API charges requests to an **escrow balance**, not your wallet. After claiming faucet USDC, deposit it into escrow in the Anjoman dashboard, or your calls stop with a $0.00 balance.

For `escrow` mode, `AGENT_PRIVATE_KEY=0x... node scripts/fund-escrow.ts [usdc]` mints test USDC, approves it and deposits it. It needs a little Sepolia ETH for gas.

## Project layout

```
mcp/            stdio MCP server (scan, markets, watch, verify)
app/            Next.js App Router: pages and API routes
  feed/         swipe feed
  candidates/   scan and verify table
  decisions/    decisions, grouped by product
  ledger/       paid answers and cost
  api/          scan, verify, run, candidates, decisions, ledger, health, miner
components/     UI components and illustrations
lib/            scan, quorum, decide, verify, telegraph client, escrow rail, store
scripts/        fund-escrow
test/           unit tests (scan, quorum, decision, provider, escrow, spend cap)
seed/           real decisions, candidates and ledger shipped with the repo
miner.yaml      provider manifest for the stock endpoint
```

## Development

```bash
npm test          # 15 unit tests, mock mode, no spend
npm run lint
npm run build
```

## Provider endpoint

`/api/miner/sku-in-stock` is a Telegraph provider for `SKU_IN_STOCK_GENERAL`. It reads a Shopify store's public `/products.json`, validates the host, and rejects local and internal addresses. The manifest is in `miner.yaml`. It is **built but not yet registered**, because it needs a public deploy URL.

## Deploying

Import the repo on Vercel. The only variable needed for real paid calls is `ANJOMAN_API_KEY`. Caps and defaults are set in code.

- **Mode:** With the key set, the app makes real paid calls. Without it, it runs in `mock` mode.
- **Storage:** Vercel's code folder is read-only, so runtime results are written to the temp folder, per instance and not permanent. A copy of the real results in `seed/` is shown until new ones are written.
- **Spend:** The API routes have no login. Anyone with the link can trigger paid calls, so keep the escrow balance small.

## Limitations

- Testnet only. Checkout is simulated.
- Stock confirmation is the weak link: few miners read live retail inventory, so many results are `NEEDS_REVIEW`.
- Small sample: five paid answers on one product so far.
- `DAILY_LIMIT_USD` limits a single run's budget. It is not a rolling daily total across calls.
- The scan uses public, low-volume data. Respect each source's terms.
- The API-key path is rate limited to 30 requests per minute.
- No authentication on the app's API routes. Run it locally or behind your own access control.

## Stack

Next.js App Router, React, TypeScript, viem, the Telegraph and Anjoman APIs, Open Prices.

---

Built for the [Telegraph Hackathon Season II](https://hackathon.telegraphprotocol.com), Mission 15 (Consumer Automation), Route 2. See `PLAN.md` and `ARCHITECTURE.md` for design notes.
