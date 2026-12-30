# Launch Risk Radar

[![tests](https://github.com/Cofson/launch-risk-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/Cofson/launch-risk-radar/actions/workflows/ci.yml) [![license](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)

Self-hosted research scanner for new token launches: it discovers new pools, collects the risk evidence that public sources offer, and records what happened next. **Not a trading bot and not financial advice.**

> **The question it answers:** What is known, and not known, about this new token?
>
> Part of a [set of open-source tools](https://github.com/Cofson) for checking the work before you trust it.

**Status:** release candidate (1.0.0-rc.8.3). The automated tests pass. Live market APIs, Telegram delivery, recovery after a database restart and long-running uptime have not been verified end to end, so do not treat it as stable.

![Launch Risk Radar dashboard with four invented tokens: signal, market cap, liquidity and forensics, where missing evidence shows as unknown](docs/images/dashboard.png)

*The dashboard with invented tokens, not market data.*

```mermaid
flowchart LR
    A[New pools and launch hints<br/>DexScreener · GeckoTerminal · optional feeds] --> B[Snapshots<br/>market cap · liquidity · trades]
    B --> C[Risk evidence<br/>authorities · holders · LP · deployer]
    C --> D{Signal rules<br/>two independent positives}
    D --> E[Dashboard, CSV and<br/>optional Telegram alert]
    C -->|missing or unverified| U[Shown as UNKNOWN,<br/>never as safe]
```

## Principles

- **Unknown is not safe.** Missing, stale or mismatched evidence stays `UNKNOWN`. A critical risk blocks an alert.
- **No verified BUY.** PRE-BUY and BUY need independently verified security evidence, which the built-in providers cannot give.
- **Observed is not realized.** Multiples such as 10x are ratios between market-cap samples, not returns anyone could have traded.

## Quick start

Needs Node.js 22 or newer.

```bash
git clone https://github.com/Cofson/launch-risk-radar.git
cd launch-risk-radar
npm ci
cp .env.example .env      # Windows: copy .env.example .env
npm test
npm start                 # http://127.0.0.1:3000
```

Without `DATABASE_URL`, state is kept in `data/state.json`; with it, in PostgreSQL. Run a single worker only: state writes replace the whole document. With Docker: `docker compose up -d --build`.

Hosting, configuration, optional feeds and Telegram alerts: [docs/OPERATIONS.md](docs/OPERATIONS.md). Set `DASHBOARD_PASSWORD` before you expose the dashboard beyond your own machine.

## What it uses

| Component | What it actually does | Limitations |
| --- | --- | --- |
| DexScreener | Profiles/boost feed and token/pool quotes | Boosts are promotional leads, not organic confirmation |
| GeckoTerminal | Four-chain new pool feed and recent trades | Pagination/coverage may omit launches and truncate trades |
| PumpPortal | Optional WebSocket `subscribeNewToken` hints | New mints may not have DEX quotes yet; not validated live |
| StonkFun | Public recent-launches API, plus an optional HTTPS JSON hint feed | Discovery hints only; may be degraded or rate-limited |
| Social | Optional public Bluesky search and an optional HTTPS JSON hint feed | No Facebook, X or Telegram scraping; shilling is not an organic signal |
| Momentum | Observed MC, liquidity, rolling snapshots, trade net USD flow | Sampling is not continuous trades indexing, no guaranteed 1–2 minute detection |
| Solana RPC | Mint/freeze authority, largest token accounts, sample owner aggregation | Sample is not all holders or linked wallet attribution; RPC may rate limit |
| GoPlus | Optional EVM token-security flags and approximate holder count | Third-party claims; not independent proof of LP lock or sellability |
| Generic intelligence | Validate source timestamp, chain, mint and pool identity | External provider must be operated by you; positive claims can't certify safety |
| Signal engine | OBSERVE, EARLY WATCH, PRE-BUY, BUY rules; 2 independent positive metrics | **BUY/PRE-BUY cannot arise safely from built-in providers**: `security.verified=false` by design |
| Alerts | Telegram on newly qualified positive signals, capped retries and delivery state | Telegram may duplicate on uncertain network success; nothing sent if unconfigured |
| History | First-observed MC, immutable first-alert MC, peak-observed MC, 1/5/15/30/60m sample comparisons | Pool-based observations are not verified executable returns |
| Auth | HTTP Basic Authentication for dashboard, health endpoint public | Use Railway TLS; password only, no user accounts or MFA |
| Store | PostgreSQL via `pg` or local atomic JSON | Single worker / no distributed lock |

Optional pool, deployer and transaction-cohort checks (Rugcheck, Solana RPC, Etherscan) are heuristics, off by default and described in the [release notes](docs/RELEASE_NOTES.md).

## Signal policy

- Eligible: market cap $5k–$30k, liquidity at least $3k, pool age at most 60 minutes, two successive snapshots no more than three minutes apart.
- **Two independent positives** from different evidence families: liquidity growth >=12%, holder growth >=15% where an actual verified sample exists, and/or positive net-flow acceleration >=20% with >$1k recent net inflow and adequate trade data. Price change alone is not an additional independent positive.
- EARLY WATCH may be emitted with unknown noncritical security evidence, *never* when a critical risk is known. PRE-BUY / BUY require independently verified security evidence; built-in providers cannot authorize them yet.
- Alerts include exact mint and separate pool, immutable MC baseline, liquidity and invalidation context. No trades executed. No routine negative / “nothing found” Telegram notifications.
- **Backtests:** only observed tokens can enter “missed 10×” lists; these are not confirmed tradable gains. No completeness claim over all launches.

## CSV export

`GET /api/export.csv` downloads the observed outcome report, behind the same HTTP Basic Auth as the dashboard:

```bash
curl -u "radar:$DASHBOARD_PASSWORD" -o outcomes.csv http://127.0.0.1:3000/api/export.csv
```

One row per observed token/pool pair whose first observed MC was $5k–$30k, highest multiple first. Columns: `chain`, `mint`, `pool`, `first_seen` (ISO 8601, UTC), `first_mc`, `first_alert_mc`, `peak_mc`, `multiple` (peak MC / first MC), `outcome`.

Missing values are empty, including `first_seen` for pools first observed before this field was recorded. Text values starting with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets do not run them as formulas. Multiples are observed MC ratios, not realized or tradable returns.

## Source layout

`src/server.js` worker + HTTP API; `discovery.js`, `launch.js`, `feeds.js`, `social.js` discovery; `watchlist.js` choice of tokens per scan; `liquidity.js` false-price check; `enrichment.js` choice of tokens for detailed checks; `intelligence.js`, `wallet.js`, `security.js`, `risk.js`, `provider.js` risk/data; `analytics.js`, `engine.js` signals; `alerts.js`, `telegram.js` delivery; `store.js`, `health.js` state/operations; `public/index.html` dashboard; `test/` automated tests.

## Limits

- **Coverage is incomplete.** GeckoTerminal checks rotate over four networks, so a chain is checked about every four minutes at the default interval. Launches can be missed.
- **Evidence is third-party.** Provider flags do not prove that liquidity is locked, that wallets are unrelated or that a token can be sold.
- **At most 180 tokens per chain are checked in one scan.** Pools younger than an hour and new launches go first; older ones take turns, so they are sampled less often.
- **A shown price is not a sale.** When liquidity falls below 20% of its recorded high, the token is marked `LIQUIDITY GONE`. When the price jumps 20 times or more between two snapshots without matching liquidity, it is marked `PRICE NOT BACKED BY LIQUIDITY`. Marked tokens cannot raise an alert, and their prices do not raise the observed peak.
- **Same-slot transactions are a hint,** not proof of a bundle.
- **No social scraping.** Private Telegram groups and Facebook comments are not monitored.
- **This source is not a hosted service.** The feed monitor under `railway/` is separate and does not run the scanner.

## Before a stable 1.0

- Provider-specific social integrations when lawful and supported.
- Reliable launch-wide buyer/holder indexing, independent security verification (LP control, bundlers, deployer history, wallet clusters) and a quantified false-positive audit.
- Real-world Telegram success acknowledgement, duplicate behavior test, live provider coverage check, and 7-day continuous Railway/Neon monitoring.
- Production-level auth/rate limits if publicly shared with multiple users; database normalized tables + distributed lease if scaled to multiple workers.

## The toolset

Five separate tools with one idea behind them: check the work before you trust it. Each shows its evidence, says what it does not know, and leaves the decision to a person.

| Tool | Question it answers | What it does |
|---|---|---|
| [spec-council](https://github.com/Cofson/spec-council) | Did we build what we meant, and what will it cost? | Turns an idea into a reviewed, locked spec, estimates the build, then checks the code against it |
| [code-council](https://github.com/Cofson/code-council) | What is wrong with this code? | Several AI reviewers with narrow roles, one merged report |
| [noetivus](https://github.com/Cofson/noetivus) | Where do the tokens and money go, and did a change help? | Local Claude Code cost report with before/after comparison |
| [pq-council](https://github.com/Cofson/pq-council) | Who is ready for quantum computers, and what is the evidence? | Post-quantum readiness of crypto networks and financial institutions |
| **launch-risk-radar** (this repository) | What is known, and not known, about this new token? | Self-hosted research scanner for token launches |

spec-council and noetivus also work together: spec-council estimates a build, noetivus measures what it really cost.

## License

[Apache-2.0](LICENSE). Earlier commits were published under the MIT License and remain available under those terms. See also [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md) and the [release notes](docs/RELEASE_NOTES.md). Built by [Filip Dimitrijević](https://github.com/Cofson).
