# Optional provider-availability monitor

Provider health checks may be implemented as an **independent Railway Function** with a five-minute cron schedule. This is not the full radar scanner and is not proof of complete market discovery or alert delivery.

Typical checks include DexScreener profiles, one rotating GeckoTerminal new-pool network per run, and optional Telegram `getMe` verification if privately configured. Public API quotas can produce HTTP 429; record failures and rotate requests conservatively.

The example monitoring table is `radar_probe_runs`; if enabled by the operator, review:

```sql
SELECT id, run_at, status, duration_ms, source_results
FROM radar_probe_runs ORDER BY run_at DESC LIMIT 10;
```

For seven-day review:

```sql
SELECT date_trunc('day', run_at) AS day,
       count(*) AS runs,
       count(*) FILTER (WHERE status='SUCCESS') AS successful,
       count(*) FILTER (WHERE status='PARTIAL') AS partial,
       count(*) FILTER (WHERE status='FAILED') AS failed
FROM radar_probe_runs
WHERE run_at >= now() - interval '7 days'
GROUP BY 1 ORDER BY 1;
```

## Telegram

Create your own bot using BotFather; rotate any token previously pasted into a conversation or issue. Start a private chat with the bot, discover the intended Chat ID using the local helper, and verify a test message before enabling real alerts. Do not publish usernames, chat IDs, bot tokens or delivery logs.
