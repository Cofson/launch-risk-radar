# RC.8 architecture and production caveats

## Standalone source vs hosted helpers

The repository contains a self-hosted Node.js scanner with a dashboard. An operator may separately deploy Railway Bun Functions for provider monitoring, token discovery, scheduled scans and an authenticated "Scan now" endpoint. **Those services have their own source and are not automatically synchronized with this repository.** This file does not expose any operator-specific services, project IDs, dashboards or databases.

## Included in the RC.8 source

- DexScreener profiles/boost hints and rotating GeckoTerminal new-pool discovery.
- Early-wallet/risk enrichment where accessible, including third-party Rugcheck/GoPlus indicators.
- Observed first market cap, preserved first-alert market cap, subsequent observed peaks and 10x/50x/100x labels.
- HTTP Basic Auth dashboard, manual scan endpoint, single-process polling and optional Telegram sending.

## Limitations

- Incomplete launch coverage, sampling intervals, public API rate limits and missing private bundles/funding graphs can cause missed or false signals.
- LP locks and creator risk assessments are third-party indicators, not independent proof of safety or sellability.
- BUY/PRE-BUY require additional independent verification not provided by built-in connectors.
- Market-cap growth is not an executable return or a verified fill price.
- For 60-second scans use a persistent process; Railway cron functions have a separate minimum interval.
- Production readiness requires an independent security review and seven days of actual measurement. Unit tests alone do not establish uptime or financial accuracy.

See [DEPLOYMENT.md](../DEPLOYMENT.md) for account-agnostic deployment instructions.
