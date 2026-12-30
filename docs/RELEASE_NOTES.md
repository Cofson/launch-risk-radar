# Release candidate notes

**License:** changed from MIT to Apache-2.0 on 26 December 2026. Earlier commits remain available under MIT.

Notes written for each release candidate, moved here from the README. They describe the state at the time; the [README](../README.md) has the current one.

## RC.4 corrections

- GitHub CI now installs npm dependencies before running tests; check syntax also.
- `GET /livez` returns process liveness independent of data-source outages; `/healthz` remains market-scanner freshness readiness. Docker and Railway use `/livez` so provider rate limits do not trigger restart loops.
- Telegram emits a first actionable signal or **severity upgrade only**, never a routine repeat or downgrade. The immutable first-alert market cap is retained across upgrades. Notifications with missing credentials do not burn retry attempts.
- Recent-only trade pages no longer claim complete five-minute flow; no qualifying net-flow momentum can be derived from incomplete window coverage.
- Existing external StonkFun and social adapters only operate with a user-operated, lawfully obtained HTTPS feed; no source coverage is claimed without it.
- Never promote the RC to production without an authenticated end-to-end run; beta versions may still have provider-coverage gaps.

## RC.5: Manual scan and monitoring

The protected dashboard contains **Scan now**. It sends `POST /api/scan` to the server, which starts the same real source-discovery + enrichment pipeline as the scheduled worker. The button **does not** trade or manufacture signals. Responses: 202 started, 409 if already running, 429 if clicked again within 20 seconds. The API is protected by dashboard Basic Auth and cross-site origin checks. The status and latest runs appear on the dashboard.

Seven-day monitoring starts when the Node service first runs and the start timestamp is persisted. The dashboard displays elapsed time, known successful/failed runs, observed alerts and a seven-day completion indicator. Run records are capped at 200 and **do not prove uptime**; monitoring a full seven days requires a running deployment and independent uptime checks. No routine Telegram health messages are sent.

StonkFun's official public `/api/v2/launches/recent` source is queried on each scan (provider may return degraded or rate-limit). `BLUESKY_ENABLED=1` enables a public Bluesky search for fresh public posts with possible mint addresses. These are only discovery hints; coordinated shills do not count as independent positive signals. GoPlus Solana security enrichment is also attempted when enabled. Unknown pool-lock/deployer-bundle checks are never called safe.

## RC.7 — targeted LP / deployer / transaction-cohort forensics

The Node.js worker is the **full radar scanner application**, not the smaller Railway provider monitor. Its job is to run every 60 seconds while its host is running; it discovers tokens, follows liquidity/market-cap snapshots, enriches candidates, applies conservative safety gates, stores state in PostgreSQL and only sends new positive, authenticated Telegram alerts. It includes a password-protected dashboard with a real `Scan now` endpoint.

New evidence modules: `src/forensics.js` (pool-specific Rugcheck market match, creator launch/rug indicators, Solana RPC pool transaction sample + same-slot and common-funding **heuristics**) and `src/evm-forensics.js` (optional Etherscan V2 contract-creator and bounded native transaction sample). These deliberately do **not** certify LP permanence, ultimate beneficial wallet ownership, first-block bundling or tradeability. Same-slot transactions are not proof of Jito bundles. Missing, mismatched or throttled provider evidence stays UNKNOWN. Critical adverse evidence prevents alerts; a token is never marked BUY solely because provider flags look clean.

For Solana, configure a **dedicated** `SOLANA_RPC_URL` and set `SOLANA_COHORT_ENABLED=1` to enable RPC cohort sampling. The public Solana endpoint is commonly rate-limited, so the default is off. `COHORT_TX_LIMIT` limits sampled parsed transactions; `MAX_FORENSICS_PER_SCAN` limits the number of examined pools in a scan. `RUGCHECK_ENABLED=1` is required for Rugcheck pool and creator hints. On EVM chains, provide `ETHERSCAN_API_KEY` for the optional contract-creator and native-history enrichment. Coverage depends on provider access and rate limits, which are recorded in scan errors.

**Source limits:** direct Facebook comments and private Telegram group data are not monitored without authorized data access. Etherscan/Rugcheck/GoPlus evidence is third-party and may be unavailable. No financial or automated trading instructions are executed.

## RC.8.2 release safety notes
- **LP units:** Rugcheck `lpLockedPct` and `lpBurnedPct` are interpreted as **0–100 percentage points**; 1 means 1%. Unknown/invalid unit data is not safety verification.
- **Watch-only:** security enrichment is incomplete, so PRE-BUY/BUY do not unlock in regular operation. Market-cap multiples are observed samples, not realizable trading returns.
- **Coverage:** GeckoTerminal rotates over four networks every minute when SCAN_MS=60000 (about four minutes between checks per chain, with best-effort API coverage); the 60-second loop does **not** mean every launch is detected within 60 seconds. Pre-DEX pool visibility is incomplete.
- **Hosted deployment:** the public source is not automatically the code running in any existing Railway functions. Deploy and validate the Node service separately.
- **Telegram:** unsent signals older than five minutes are never replayed after a bot is configured. Rotate previously exposed bot tokens prior to any use.
- **Lockfile:** `package-lock.json` is committed, and CI and Docker use `npm ci`.

See [RC.8.1](history/releases/rc8.1-gates.md) and [RC.8.2](history/releases/rc8.2-gates.md) release gates.

## RC.8.3

- The dashboard shows the released version. RC.8.2 was labeled RC.8.1 on screen.
- The README shows the dashboard with invented tokens.
- CI actions updated. No change to discovery, scoring or alerts.

## Unreleased

- **New launches were dropped once 180 tokens were tracked on a chain.** Older tokens took every place, so a new one was seen once and never compared. Pools younger than an hour and unseen launches now go first, and older tokens take turns.
- **Drained pools no longer count as gains.** A pool can show a high price after its liquidity is gone. Such a price no longer raises the observed peak, so it cannot create a false 10x in the outcome report or the CSV export.
- **New warning:** `LIQUIDITY GONE`, or `PRICE SHOWN, LIQUIDITY GONE`, when liquidity is below 20% of its high in the stored samples (up to 24 hours) and that high was at least $3,000. It counts as a critical risk and blocks alerts.
- Peaks stored before this change are not corrected. They leave the state after seven days without an observation, except for tokens that raised an alert.
- **New warning:** `PRICE NOT BACKED BY LIQUIDITY`, when the price jumps 20 times or more between two snapshots and liquidity is below a fifth of what a constant-product pool would show. The mark stays until the price is back below five times the level it jumped from. It blocks alerts and does not raise the observed peak.
- A price seen while the pool has less than $3,000 of liquidity no longer raises the observed peak.
- Marks now outlast the 24 hours of stored samples.
- **Trade flow of new pools can be complete.** The provider returns the last 300 trades of 24 hours. A page that is not full is the whole history of a pool younger than a day, so its net flow is known. Before, a pool younger than ten minutes never had a known net flow.
- **Net-flow growth has a second baseline.** When the previous scan had no complete flow, the five minutes before the current window are used, from the same reply.
- **Fewer wasted requests.** On Solana, trades are requested only when liquidity has just grown by 12% or more, because no signal is possible without it unless `INTELLIGENCE_URL` is set. Such tokens may exceed `MAX_ENRICH_PER_SCAN` by up to four.
- These changes make Solana signals more likely. They do not make them profitable.
