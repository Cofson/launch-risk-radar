> **Repository vs hosted instances:** This is the standalone Node.js source. Some installations may use separate Bun functions for scanning/monitoring; they are not builds of this repository. See [Deployment](docs/DEPLOYMENT.md) and [Architecture & limitations](docs/RC8_PRODUCTION_UPDATE.md).

# Launch Risk Radar — v1.0.0-rc.8

**MIT-licensed, self-hosted research scanner. Not a trading bot or financial advice.** Written for Node.js 22 and PostgreSQL/Neon; runs continuously on one persistent server rather than relying on a browser or hourly ChatGPT task.

> **Status: release candidate.** Unit tests pass locally. External market APIs, Telegram delivery, auth through a real HTTPS proxy, DB restart recovery and Railway uptime have NOT been verified end to end. Do not call this stable or a validated BUY system. Never auto-execute transactions.

**RC.8:** rotating GeckoTerminal new-pool discovery, observed 10x/50x/100x reporting, and tested source parser. These source changes are separate from the active Railway Bun functions.

## Quick start

```bash
npm install
cp .env.example .env
npm run check:public
npm test
npm start
# http://127.0.0.1:3000
```

On Windows, use `copy .env.example .env` instead of `cp`. Edit `.env`, never commit it. Without `DATABASE_URL` the app persists to `data/state.json` and survives restarts when that directory is durable. With `DATABASE_URL`, it uses the `radar_state` PostgreSQL table. Running more than one worker on the same database is **unsupported**, because state writes are full-document replacement.

### Docker

```bash
docker compose up -d --build
```

If using `DATABASE_URL`, prefer a managed PostgreSQL service and remove `DATA_DIR` reliance; if not, use the Docker volume. The Dockerfile includes `/healthz` healthcheck. Only launch one container replica.

### Railway deployment

1. Publish this folder as a **public GitHub repository** (the ZIP itself is not a published repository).
2. In Railway create a new project / GitHub service linked to the repository. `railway.json` selects the Dockerfile. Use one replica and a persistent service; deploy on the main branch.
3. Set `HOST=0.0.0.0`, `DASHBOARD_PASSWORD=<strong random value>`, `DATABASE_URL=<Neon connection URI>`, `SCAN_MS=60000`. Optionally set Telegram and provider credentials. Set them in Railway Variables, NOT in source control.
4. Generate a Railway HTTPS domain. Open the homepage with HTTP Basic Auth (`radar` / the password). `/healthz` returns 200 only after the last successful scan within five minutes; 503 otherwise, which may indicate upstream providers are unavailable, not necessarily process failure.
5. Check deployment logs, `/api/state` run records, Telegram delivery, Neon table and restart recovery. Start monitoring from the **first confirmed successful deployment**, not from the day the archive was created.

Create your own Neon/Postgres database and store its connection string in a private environment variable. No database connection string is included here.

## Built-in capabilities

| Component | What it actually does | Limitations |
| --- | --- | --- |
| DexScreener | Profiles/boost feed and token/pool quotes | Boosts are promotional leads, not organic confirmation |
| GeckoTerminal | Four-chain new pool feed and recent trades | Pagination/coverage may omit launches and truncate trades |
| PumpPortal | Optional WebSocket `subscribeNewToken` hints | New mints may not have DEX quotes yet; not validated live |
| StonkFun | Optional HTTPS JSON hint adapter | **Not direct StonkFun API integration**; requires your lawful feed |
| Social | Optional HTTPS JSON hint adapter | Not Facebook/X/Telegram scraping; bot shills aren't organic signals |
| Momentum | Observed MC, liquidity, rolling snapshots, trade net USD flow | Sampling is not continuous trades indexing, no guaranteed 1–2 minute detection |
| Solana RPC | Mint/freeze authority, largest token accounts, sample owner aggregation | Sample is not all holders or linked wallet attribution; RPC may rate limit |
| GoPlus | Optional EVM token-security flags and approximate holder count | Third-party claims; not independent proof of LP lock or sellability |
| Generic intelligence | Validate source timestamp, chain, mint and pool identity | External provider must be operated by you; positive claims can't certify safety |
| Signal engine | OBSERVE, EARLY WATCH, PRE-BUY, BUY rules; 2 independent positive metrics | **BUY/PRE-BUY cannot arise safely from built-in providers**: `security.verified=false` by design |
| Alerts | Telegram on newly qualified positive signals, capped retries and delivery state | Telegram may duplicate on uncertain network success; nothing sent if unconfigured |
| History | First-observed MC, immutable first-alert MC, peak-observed MC, 1/5/15/30/60m sample comparisons | Pool-based observations are not verified executable returns |
| Auth | HTTP Basic Authentication for dashboard, health endpoint public | Use Railway TLS; password only, no user accounts or MFA |
| Store | PostgreSQL via `pg` or local atomic JSON | Single worker / no distributed lock |

### Signal policy

- Eligible: market cap $5k–$30k, liquidity at least $3k, pool age at most 60 minutes, two successive snapshots no more than three minutes apart.
- **Two independent positives** from different evidence families: liquidity growth >=12%, holder growth >=15% where an actual verified sample exists, and/or positive net-flow acceleration >=20% with >$1k recent net inflow and adequate trade data. Price change alone is not an additional independent positive.
- EARLY WATCH may be emitted with unknown noncritical security evidence, *never* when a critical risk is known. PRE-BUY / BUY require independently verified security evidence; built-in providers cannot authorize them yet.
- Alerts include exact mint and separate pool, immutable MC baseline, liquidity and invalidation context. No trades executed. No routine negative / “nothing found” Telegram notifications.
- **Backtests:** only observed tokens can enter “missed 10×” lists; these are not confirmed tradable gains. No completeness claim over all launches.

### CSV export

`GET /api/export.csv` downloads the observed outcome report, behind the same HTTP Basic Auth as the dashboard:

```bash
curl -u "radar:$DASHBOARD_PASSWORD" -o outcomes.csv http://127.0.0.1:3000/api/export.csv
```

One row per observed token/pool pair whose first observed MC was $5k–$30k, highest multiple first. Columns: `chain`, `mint`, `pool`, `first_seen` (ISO 8601, UTC), `first_mc`, `first_alert_mc`, `peak_mc`, `multiple` (peak MC / first MC), `outcome`.

Missing values are empty, including `first_seen` for pools first observed before this field was recorded. Text values starting with `=`, `+`, `-` or `@` are prefixed with `'` so spreadsheets do not run them as formulas. Multiples are observed MC ratios, not realized or tradable returns.

### Config

| Variable | Purpose |
| --- | --- |
| `PORT`, `HOST`, `SCAN_MS` | Server and polling (>= 60s) |
| `DATABASE_URL` | Neon/Postgres storage (optional) |
| `DASHBOARD_PASSWORD` | Required when bound beyond loopback |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Optional Telegram sends |
| `PUMP_STREAM=1` | Optional PumpPortal hints |
| `SOLANA_RPC_URL` | Optional higher-capacity Solana RPC |
| `GOPLUS_ENABLED=1`, `GOPLUS_ACCESS_TOKEN` | Experimental EVM risk checks |
| `INTELLIGENCE_URL` | Third-party wallet/security evidence API |
| `SOCIAL_FEED_URL`, `STONKFUN_FEED_URL`, `LAUNCH_FEED_URL` | Optional external HTTPS JSON discovery feeds |
| `DISABLE_SCAN=1` | Local demo/testing mode only |

#### Feed contract

Each optional feed must respond with a JSON array:

```json
[{"chain":"solana","mint":"9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump","time":"2026-11-30T20:00:00Z"}]
```

Feed timestamps must be from the last hour. Neither social mention nor paid boost counts as independent on-chain confirmation. The scanner ignores unsupported chain names and invalid contract formats.

## Source layout

`src/server.js` worker + HTTP API; `discovery.js`, `launch.js`, `feeds.js`, `social.js` discovery; `intelligence.js`, `wallet.js`, `security.js`, `risk.js`, `provider.js` risk/data; `analytics.js`, `engine.js` signals; `alerts.js`, `telegram.js` delivery; `store.js`, `health.js` state/operations; `public/index.html` dashboard; `test/` automated tests.

## Operations and security

- **Critical:** on Railway, set password before enabling public host; don't run unauthenticated dashboard publicly. Never commit token keys, database strings or OAuth secrets.
- The app collects public mint/pool metadata and optional public transaction signer addresses; it does not track users of this dashboard. Keep DB private.
- Missing feed data is explicitly unknown, never zero/secure; do not interpret a passing unit test as validation of third-party data accuracy.
- Optional GoPlus and other providers may impose rate limits, authentication, or charges. Observe their terms.
- GitHub Actions runs public-release checks and tests on pushes. `.gitignore` excludes secrets/state. Open a PR with tests when adding feeds. See `docs/PUBLIC_RELEASE_CHECKLIST.md`.
- Root `LICENSE`: MIT.

## Stable v1.0 acceptance criteria (still open)

- Direct StonkFun and provider-specific social integrations when lawful and supported.
- Reliable launch-wide buyer/holder indexing, independent security verification (LP control, bundlers, deployer history, wallet clusters) and a quantified false-positive audit.
- Real-world Telegram success acknowledgement, duplicate behavior test, live provider coverage check, and 7-day continuous Railway/Neon monitoring.
- Production-level auth/rate limits if publicly shared with multiple users; database normalized tables + distributed lease if scaled to multiple workers.

This release is provided as a complete **source repository ZIP**; no claim is made that its contents have been published to a GitHub remote or deployed successfully.

## RC.4 corrections

- GitHub CI now installs npm dependencies before running tests; check syntax also.
- `GET /livez` returns process liveness independent of data-source outages; `/healthz` remains market-scanner freshness readiness. Docker and Railway use `/livez` so provider rate limits do not trigger restart loops.
- Telegram emits a first actionable signal or **severity upgrade only**, never a routine repeat or downgrade. The immutable first-alert market cap is retained across upgrades. Notifications with missing credentials do not burn retry attempts.
- Recent-only trade pages no longer claim complete five-minute flow; no qualifying net-flow momentum can be derived from incomplete window coverage.
- Existing external StonkFun and social adapters only operate with a user-operated, lawfully obtained HTTPS feed; no source coverage is claimed without it.
- Never promote the RC to production without an authenticated end-to-end run; beta versions may still have provider-coverage gaps.

### Actual infrastructure status (at release generation)
This repository has no embedded connection to a live production instance. Deploy to your own Railway project and configure your own database privately.


## RC.5: Manual scan and monitoring

The protected dashboard now contains **Scan now**. It sends `POST /api/scan` to the server, which starts the same real source-discovery + enrichment pipeline as the scheduled worker. The button **does not** trade or manufacture signals. Responses: 202 started, 409 if already running, 429 if clicked again within 20 seconds. The API is protected by dashboard Basic Auth and cross-site origin checks. The status and latest runs appear on the dashboard.

Seven-day monitoring starts when the Node service first runs and the start timestamp is persisted. The dashboard displays elapsed time, known successful/failed runs, observed alerts and a seven-day completion indicator. Run records are capped at 200 and **do not prove uptime**; monitoring a full seven days requires a running deployment and independent uptime checks. No routine Telegram health messages are sent.

StonkFun's official public `/api/v2/launches/recent` source is queried on each scan (provider may return degraded or rate-limit). `BLUESKY_ENABLED=1` enables a public Bluesky search for fresh public posts with possible mint addresses. These are only discovery hints; coordinated shills do not count as independent positive signals. GoPlus Solana security enrichment is also attempted when enabled. Unknown pool-lock/deployer-bundle checks are never called safe.

### Telegram bot setup

1. In Telegram open the verified [@BotFather](https://t.me/BotFather), issue `/newbot`, and create a bot yourself. **The service cannot create a Telegram bot on your behalf.**
2. Open your newly created bot and send `/start`; obtain the intended chat ID via the official Bot API `getUpdates` endpoint or your own Telegram tooling. Never publish the bot token or the chat ID.
3. Configure `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` **only** in your hosting secret variables; redeploy and validate by sending a deliberate test message to your own chat. The radar does not send "nothing found" notifications.
4. Rotate the token in BotFather if it has ever leaked.

**Security limits:** Market data and public API flags do not prove LP lock, linked-wallet ownership, first-block bundles or deployer funding history. No BUY label may be treated as verified in this version. Some social sources require separate authorization. Live end-to-end integration testing is required after deployment.

Optional `RUGCHECK_ENABLED=1` queries the Rugcheck Solana token report API for creator, risks, insider network indicators and locked liquidity percentage. Provider flags are unverified, can be stale or missing, and are not equivalent to proving a specific pool cannot be rugged.

### Telegram connectivity test (no fake trading alerts)

`node --env-file=.env scripts/telegram-check.mjs` validates Bot API credentials without sending messages. Add `--send-test` **only** if you explicitly want one test message to your configured chat. This still requires a bot you created via BotFather and the chat ID.

See `docs/RC5_COMPLETION_STATUS.md` for what is implemented and what is blocked.


## Telegram onboarding / security (RC.6)

The bot token and DB credential must **never** be included in public source or GitHub. Configure `TELEGRAM_BOT_TOKEN` in Railway Variables. The Telegram API will not send a private message until its user has started the chat.

1. Open the bot in Telegram and send `/start`.
2. With credentials supplied locally via `.env`, run `node --env-file=.env scripts/telegram-check.mjs --discover-chat`. This prints candidate chat IDs from recent Telegram updates but does **not** send messages or auto-bind unknown users.
3. Set the intended `TELEGRAM_CHAT_ID` in Railway Variables, then run `node --env-file=.env scripts/telegram-check.mjs --send-test` (one intentionally labeled test message).
4. A real eligible positive signal sends a Telegram alert; no negative or routine scanner status messages.

The token used during development was shared in chat. Rotate it via `@BotFather` (`/revoke`) before public production, then replace the Railway variable. Never paste tokens in GitHub issues, `.env.example`, or documentation. A connected Railway account does not imply the source code has been deployed. A GitHub repo or local Railway CLI login is needed for source transfer.


### Live Railway feed monitor (separate from the full scanner)

See [docs/LIVE_MONITOR.md](docs/LIVE_MONITOR.md). A lightweight cron function running every five minutes has been deployed and its Neon writes verified; it only checks upstream availability, not radar signals. This does not mean the Node.js app or Scan now button has been deployed.

## RC.7 — targeted LP / deployer / transaction-cohort forensics

The Node.js worker is the **full radar scanner application**, not the smaller Railway provider monitor. Its job is to run every 60 seconds while its host is running; it discovers tokens, follows liquidity/market-cap snapshots, enriches candidates, applies conservative safety gates, stores state in PostgreSQL and only sends new positive, authenticated Telegram alerts. It includes a password-protected dashboard with a real `Scan now` endpoint.

New evidence modules: `src/forensics.js` (pool-specific Rugcheck market match, creator launch/rug indicators, Solana RPC pool transaction sample + same-slot and common-funding **heuristics**) and `src/evm-forensics.js` (optional Etherscan V2 contract-creator and bounded native transaction sample). These deliberately do **not** certify LP permanence, ultimate beneficial wallet ownership, first-block bundling or tradeability. Same-slot transactions are not proof of Jito bundles. Missing, mismatched or throttled provider evidence stays UNKNOWN. Critical adverse evidence prevents alerts; a token is never marked BUY solely because provider flags look clean.

For Solana, configure a **dedicated** `SOLANA_RPC_URL` and set `SOLANA_COHORT_ENABLED=1` to enable RPC cohort sampling. The public Solana endpoint is commonly rate-limited, so the default is off. `COHORT_TX_LIMIT` limits sampled parsed transactions; `MAX_FORENSICS_PER_SCAN` limits the number of examined pools in a scan. `RUGCHECK_ENABLED=1` is required for Rugcheck pool and creator hints. On EVM chains, provide `ETHERSCAN_API_KEY` for the optional contract-creator and native-history enrichment. Coverage depends on provider access and rate limits, which are recorded in scan errors.

**Deployment:** this ZIP is a local repository, **not** a published GitHub repository or running Railway Node service. To launch the complete backend, publish the directory to a GitHub repo, then connect it to the pre-created Railway `radar-scanner` service. Railway should run `npm start`, on Node 22, with `DATABASE_URL`, `DASHBOARD_PASSWORD`, the relevant provider variables and (when approved) Telegram bot credentials. The smaller `radar-feed-monitor` and `radar-dashboard-live` services already running on Railway are telemetry-only and must not be confused with this scanner. Verify actual Railway deployment status `SUCCESS`, `/livez` status, `/healthz` market freshness, database writes and a test alert before calling it production-ready.

**Source limits:** direct Facebook comments and private Telegram group data are not monitored without authorized data access. Etherscan/Rugcheck/GoPlus evidence is third-party and may be unavailable. No financial or automated trading instructions are executed.

## RC.8.2 release safety notes
- **LP units:** Rugcheck `lpLockedPct` and `lpBurnedPct` are interpreted as **0–100 percentage points**; 1 means 1%. Unknown/invalid unit data is not safety verification.
- **Watch-only:** security enrichment is incomplete, so PRE-BUY/BUY do not unlock in regular operation. Market-cap multiples are observed samples, not realizable trading returns.
- **Coverage:** GeckoTerminal rotates over four networks every minute when SCAN_MS=60000 (about four minutes between checks per chain, with best-effort API coverage); the 60-second loop does **not** mean every launch is detected within 60 seconds. Pre-DEX pool visibility is incomplete.
- **Hosted deployment:** the public source is not automatically the code running in any existing Railway functions. Deploy and validate the Node service separately.
- **Telegram:** unsent signals older than five minutes are never replayed after a bot is configured. Rotate previously exposed bot tokens prior to any use.
- **Release gate / lockfile blocker:** `package-lock.json` could not be generated in the offline audit environment. The repository continues to use `npm install`; **do not claim reproducible builds** until `npm install --package-lock-only` is run online, its generated lockfile is reviewed and committed, and Docker/CI are changed to `npm ci`. Run `npm test`, `npm run check:public`, `npm audit --omit=dev --audit-level=high`, and external secret scanning; require a live DB/restart/provider canary before claiming stable v1.0.

See [RC.8.1 release gates](RELEASE_GATES_RC8_1.md) for verified repairs and externally blocked steps.


## RC.8.2: release hardening and lockfile bootstrap

The public repository is prepared with no credentials or production project IDs. `.env.example` contains **empty** secret placeholders; configure your own secrets in the deployment provider, not Git.

**Release fails closed until a genuine online npm lockfile is created.** GitHub CI and Docker require `npm ci`; `scripts/release-gate.mjs` checks the lock structure and package manifest. An uncommitted or fabricated lockfile is not acceptable. If the machine cannot access the npm registry, publish this as experimental source only and do not advertise passing CI or Docker builds.

After creating the GitHub repository, run **Actions → Prepare reviewed dependency lockfile → Run workflow**, download the verified lockfile artifact and commit its `package-lock.json` at repository root. Review the generated file and verify ordinary CI completes, including Gitleaks and `npm audit`. Enable GitHub private vulnerability reporting and push protection via repository Settings. See `RELEASE_GATES_RC8_2.md`.

The project includes a local smoke test and 74 node:test cases. **This is not proof of a seven-day canary, complete launch indexing, cloud database failover, or live Telegram delivery.** Existing Bun functions may still run in a separate Railway project and are not the same software as this Node.js package.
