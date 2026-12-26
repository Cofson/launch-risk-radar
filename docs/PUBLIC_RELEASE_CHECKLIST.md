# Public release checklist

Before making a repository public:

- [ ] Online: generate, review and commit `package-lock.json`; convert CI/Docker to `npm ci` and run `npm run check:public`, `npm test`, `npm audit --omit=dev --audit-level=high`. This gate has **not passed** in the offline build environment.
- [ ] Verify `.gitignore` excludes all `.env` files, exported provider credentials, local state, logs and any backups.
- [ ] Ensure docs contain **no actual Railway/Neon project IDs, account names, private bot usernames, real chat IDs or operational domains**. Generic documentation links to providers are fine.
- [ ] Verify no Telegram bot token, shared scanner secret, dashboard password, Neon connection URI, RPC API key or private wallet credential is in tracked files or Git history.
- [ ] Rotate any secrets that may have been exposed **before** uploading, including tokens previously pasted in chat. Source cleanup does not rotate credentials.
- [ ] Enable GitHub secret scanning / push protection where available and restrict repository write access.
- [ ] Confirm Apache-2.0 licensing is intentional. It permits commercial redistribution and hosted reuse.
- [ ] Label the release as experimental / research, not an audited signal or profitable trading system.
- [ ] Perform real-world provider coverage, auth, rate-limit and alert-delivery tests before publishing a stable release.

**Do not import a private Git history with accidentally committed secrets.** For a new open-source repo, commit only the audited directory from this release.

- [ ] Enable **Private vulnerability reporting** under GitHub repository Settings → Code security and analysis. This requires an existing public repository and cannot be enabled by source files alone.
- [ ] Validate PostgreSQL durability, exclusive writer lease, state restore, recovery and alert replay behavior against a real database.
- [ ] Measure 7 consecutive days of actual market feed uptime, coverage, alert freshness, delay, false positives and misses.
