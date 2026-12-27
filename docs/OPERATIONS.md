# Running Launch Risk Radar

Deployment, configuration, alerts and operations. What the tool does and its limits are in the [README](../README.md); the general deployment guide is [DEPLOYMENT.md](DEPLOYMENT.md).

## Railway

1. Fork this repository.
2. In Railway create a new project / GitHub service linked to your fork. `railway.json` selects the Dockerfile. Use one replica and a persistent service; deploy on the main branch.
3. Set `HOST=0.0.0.0`, `DASHBOARD_PASSWORD=<strong random value>`, `DATABASE_URL=<Neon connection URI>`, `SCAN_MS=60000`. Optionally set Telegram and provider credentials. Set them in Railway Variables, NOT in source control.
4. Generate a Railway HTTPS domain. Open the homepage with HTTP Basic Auth (`radar` / the password). `/healthz` returns 200 only after the last successful scan within five minutes; 503 otherwise, which may indicate upstream providers are unavailable, not necessarily process failure.
5. Check deployment logs, `/api/state` run records, Telegram delivery, Neon table and restart recovery.

Create your own Neon/Postgres database and store its connection string in a private environment variable. No database connection string is included here.

## Configuration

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

### Feed contract

Each optional feed must respond with a JSON array:

```json
[{"chain":"solana","mint":"9LuwgFQemAoV9rgVBBtwbRSxBmamcRRbysEK8yL2pump","time":"2026-11-30T20:00:00Z"}]
```

Feed timestamps must be from the last hour. Neither social mention nor paid boost counts as independent on-chain confirmation. The scanner ignores unsupported chain names and invalid contract formats.

## Telegram alerts

1. Create a bot with [@BotFather](https://t.me/BotFather) (`/newbot`), open it and send `/start`. Telegram does not deliver private messages before that.
2. With the token in your local `.env`, run `node --env-file=.env scripts/telegram-check.mjs --discover-chat`. It prints candidate chat IDs and sends nothing.
3. Set `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` in your host's secret variables, never in the repository.
4. Run `node --env-file=.env scripts/telegram-check.mjs --send-test` to send one labelled test message. Without a flag the script only checks the credentials.

The radar alerts on a first qualifying signal or a severity upgrade. It sends no "nothing found" or health messages, and never replays signals older than five minutes. If a token has ever been exposed, rotate it in BotFather (`/revoke`).

## Operations and security

- **Critical:** on Railway, set password before enabling public host; don't run unauthenticated dashboard publicly. Never commit token keys, database strings or OAuth secrets.
- The app collects public mint/pool metadata and optional public transaction signer addresses; it does not track users of this dashboard. Keep DB private.
- Missing feed data is explicitly unknown, never zero/secure; do not interpret a passing unit test as validation of third-party data accuracy.
- Optional GoPlus and other providers may impose rate limits, authentication, or charges. Observe their terms.
- GitHub Actions runs public-release checks and tests on pushes. `.gitignore` excludes secrets/state. Open a PR with tests when adding feeds. See [PUBLIC_RELEASE_CHECKLIST.md](history/PUBLIC_RELEASE_CHECKLIST.md).
