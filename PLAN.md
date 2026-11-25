# PLAN — Price-Error Hunter (today = Nov 25; deadline Dec 1 23:59 UTC)

## Day by day
- [ ] **Nov 25** — Sign in anjoman.ai; faucet test USDC + Sepolia ETH; one real paid `/engine/v1/ask` call (e.g. `CRYPTO_PRICE_USD`) to prove the x402/escrow flow. Read schemas: `GET /engine/v1/intents/LIVE_SHELF_PRICE` and `SKU_IN_STOCK` (+ children, miner lists, lifecycle). `/claim` issue #203. Post **update #1** (problem + plan, disclose hackathon participation, tag @Telegraphprotoc).
- [ ] **Nov 26** — `lib/telegraph.ts` (ask, direct ask, receipt parse, cost ledger). `lib/scan.ts` (Stage 0 free scan). Data types in ARCHITECTURE.md.
- [ ] **Nov 27** — `/api/verify` quorum logic + decision engine + failure cases (miner timeout, 400 invalid_params, 503 no_compatible_miner, disagreement). Tests with fixtures.
- [ ] **Nov 28** — Provider: `SKU_IN_STOCK` miner endpoint + YAML, validate at dashboard/earn, register. Evaluator: truth-source YAML + signed upload. Post **update #2** with real receipts.
- [ ] **Nov 29** — End-to-end run on 3 real products; collect evidence (receipts, signal hashes, cost per verified deal). Write tutorial.
- [ ] **Nov 30** — Demo video (2–5 min: problem → Telegraph request → provider evidence → cost → result → how to try). Submit app at anjoman.ai/dashboard/apps/submit. Post **update #3** (working result + limitations). `/submit` on issue #203.
- [ ] **Dec 1** — Official H2 form before 23:59 UTC. Buffer for fixes only.

## Cut line (if behind)
Priority: (1) paid purchase + decision with receipts (required) → (2) docs/demo/updates → (3) provider → (4) evaluator truth source. Don't announce a track that doesn't work.

## Submission checklist (Section 8)
- [ ] Project details: team, track(s), name, mission(s), working link, GitHub user that starred bounties repo
- [ ] 2–5 min demo video
- [ ] Beginner run steps (prereqs, config, sample request, expected result, network, spend limits, limitations)
- [ ] Evidence: receipts, requests, accounting, endpoints, tests
- [ ] Public summary + 5 commercial answers (who/improves/does today/why adopt/how to try)
- [ ] Links to 3+ public updates, tutorial, independent tester evidence
- [ ] Showcase permissions
- [ ] Star github.com/telegraphprotocol/bounties

## Status (2026-11-25, evening)
- [x] Backend: `lib/{scan,quorum,decide,verify,provider,telegraph,store}.ts`; API: `/api/scan`, `/api/verify`, `/api/run`, `/api/decisions`, `/api/ledger`, `/api/health`, `/api/miner/sku-in-stock` (our provider)
- [x] 9 unit tests pass (`npm test`); live free paths verified: Open Prices scan found real candidates at 25% threshold (default 40% found none in 100 fresh records — anomalies are rare); provider endpoint answered a real Shopify store (allbirds.com) and rejects localhost (SSRF guard)
- [x] Mock paid run end-to-end (mock numbers are NOT evidence)
- [ ] First real paid run: `ANJOMAN_API_KEY` + `PAYMENT_MODE=apikey`; confirm reply fields `price` / `in_stock`
- [ ] Deploy publicly (Vercel) → put URL in `miner.yaml` → register at anjoman.ai/dashboard/earn
- [ ] Track 3: both intents are class **judgment**, so a deterministic truth-source does NOT apply; evaluator route would need preference-pair data — likely skip
- Note: most live SKU_IN_STOCK miners read Open Food/Beauty Facts (barcode data), not live retail stock; expect NEEDS_REVIEW often. Be honest in the demo.
- [x] Escrow rail added (same as router; `PAYMENT_MODE=escrow`, `scripts/fund-escrow.ts`). Signature format verified live (refused only for insufficient escrow). Funded paid answer still untested.
