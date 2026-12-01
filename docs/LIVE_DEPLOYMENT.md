# Self-hosted deployment and verification

This is a **public, account-agnostic** deployment guide. No live service, database, domain, user identity or private environment ID is embedded in this repository.

The Node.js scanner here is distinct from optional Railway Bun Function implementations used by some operators. Deploying only a monitor does not deploy this full scanner.

## Railway (or comparable persistent container host)

1. Fork or clone the repository; configure a GitHub-connected service with `Dockerfile` / `railway.json`.
2. Provision a PostgreSQL database (Neon is supported). Set `DATABASE_URL` in **private** service variables, not in the repository.
3. Set `HOST=0.0.0.0`, a strong `DASHBOARD_PASSWORD`, `SCAN_MS=60000` and `NODE_ENV=production`. Avoid multiple scanner replicas: the current store does not support distributed state leases.
4. Do **not** enable Telegram until you own the bot, have its Chat ID and have verified delivery; set credentials only in deployment secrets.
5. Check Railway terminal deployment status `SUCCESS`; check `/livez` for process liveness and `/healthz` for provider-data freshness. Authenticated homepage/API should require Basic Auth.
6. Confirm real observations persist in the database, including after restart; test scan-on-demand only in your own authenticated environment.
7. Monitor actual provider rate limits, false positives, alert latency, and seven consecutive days of run results before calling the app stable.

## Security boundaries

Never publish `.env`, database connection URIs, bot tokens, auth passwords, private upstream access keys, personal chat IDs, account IDs or operational incident logs. Rotate previously exposed credentials in the original provider account; cleaning this ZIP does not revoke secrets already issued.

The research scanner cannot prove the safety of a new token from public data. `UNKNOWN` risk must not become `BUY`. The app does not trade.
