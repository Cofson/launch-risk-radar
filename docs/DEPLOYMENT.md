# Deployment checklist (Railway + Neon)

## Pre-deploy
- [ ] Source in user-controlled GitHub repository (public if MIT open source)
- [ ] Railway service connected to GitHub repo; one worker replica
- [ ] Neon database URI stored in `DATABASE_URL` Railway variable (never in Git)
- [ ] `DASHBOARD_PASSWORD` set; use `HOST=0.0.0.0`
- [ ] Optional Telegram credentials set through Railway Variables
- [ ] Optional upstream RPC and providers configured; no public credentials in logs

## Verification
- [ ] Railway terminal deployment status `SUCCESS`
- [ ] HTTPS domain is accessible with Basic Auth (username `radar`)
- [ ] `GET /healthz` returns 200 *after a successful scan*; 503 otherwise
- [ ] Dashboard `/api/state` shows real scans and provenance
- [ ] `SELECT id FROM radar_state` in Neon returns row 1 after scanning
- [ ] Restart service: persisted state remains, first alert MC unchanged
- [ ] A *real qualifying* positive signal triggers one Telegram message with exact mint/pool. Do not inject fabricated trading data into production.
- [ ] Record 7 days uptime, API errors, alert latency and provider coverage before calling stable

## Rollback
Redeploy the last known good Railway deployment from the dashboard. Database payload format currently uses a single row; backup JSON payload before upgrades. Do not deploy multiple replicas.


## Public repository handoff

Attach **your own** repository to **your own** Railway project. Never hardcode service IDs or environment IDs in shared files. Set `DATABASE_URL` and `DASHBOARD_PASSWORD` as private variables and test `/livez` and `/healthz` separately. If another scanner already writes to the database, stop it before enabling this scanner to avoid duplicate history or alerts.
