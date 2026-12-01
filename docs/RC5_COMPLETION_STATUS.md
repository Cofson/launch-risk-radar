# RC.5 completion and production limitations

## Implemented and unit-tested
- Browser **Scan now**: Basic-authenticated `POST /api/scan`; server pipeline triggered on demand; 202/409/429 and Origin/cross-site restrictions; no trade execution.
- Official StonkFun v2 recent launch API discovery; decodes only valid recent Solana mints and rejects degraded data.
- Bluesky public-post search adapter for exact mint references; optional, API may require authentication or block anonymous searches. Posts are **not** independent organic proof.
- GoPlus EVM and Solana token security API adapter; Solana RPC top-owner concentration.
- Rugcheck Solana token report adapter: LP-locked share, creator, token risks, top holders, insider-network count, where provided. Not a pool-specific verification.
- Persisted daily scan monitoring counters and progress against seven-day elapsed window; does **not** prove actual uptime.
- Telegram `sendMessage` production logic and retry queue, plus `scripts/telegram-check.mjs` integration utility.

## Not complete / external prerequisites
- Actual Telegram bot creation, chat ID and sending a **real** test requires user to create bot via @BotFather and supply secrets in Railway environment variables.
- Direct Facebook comments, X replies, Reddit Data API, private Telegram data not connected; require authorized access or platform integrations. Scraping restricted content is out of scope.
- Fully conclusive LP control, exact deployer funding graph and bundle analysis are not available from the current provider data. Their absence never certifies the token safe.
- Live source API calls could not be tested from the build environment (outbound network unavailable). Provider rate limits/contract drift may prevent scans.
- Seven-day historical uptime **not achieved** until the service has run online continuously with an independent uptime probe for a complete 7-day window.
- Railway project and service exist, Neon DATABASE_URL is configured, but **the service has no deployed application image or GitHub source**. Public source must first be pushed to a GitHub repo and connected. Configure dashboard auth before public exposure.
- Stable BUY safety certification remains unavailable. No executed trades.

## Safety
A published source repository must never contain `.env`, DATABASE_URL, Telegram bot token, or dashboard password. A successful HTTP healthcheck is not evidence the scanner has discovered profitable tokens. Historical observed MC multiples are not executable returns.
