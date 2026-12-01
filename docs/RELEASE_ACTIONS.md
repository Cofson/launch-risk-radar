# Release action checklist for RC.8.2

The following actions require an owner with access to their own GitHub and Railway accounts. Do not copy secrets into issues, Actions workflow source, Markdown or pull requests.

1. Public source: Create a repository, add *only* the contents of this archive, and turn on secret scanning/push protection and private vulnerability reporting.
2. Lockfile: Run the included manual Actions workflow `Prepare reviewed dependency lockfile`, download its artifact, examine the lockfile, then commit `package-lock.json`. This is required before the ordinary CI or Docker build will pass. No generated lockfile was fabricated offline.
3. CI: Ensure `npm ci`, `npm run release:gate`, unit tests, secret checks and high-severity `npm audit` all pass. Do not use force-merge to bypass failing checks.
4. Deploy: Connect the repository to the full Node.js Railway service, use your own fresh secrets and protected HTTPS domain. Confirm a terminal Railway `SUCCESS` and `/livez`, `/healthz` and authenticated `/api/state` on **this exact deployment**.
5. Database: Verify Neon writes, restart the Node app, verify preserved first-observed/first-alert MC and no duplicate alerts. Test failover/reconnect with a disposable environment or a controlled maintenance window.
6. Monitor: Check each day for seven days, recording source success, data gaps, scanner freshness, notifications and missed multi-x opportunities. Avoid claiming a completed canary before day 7.
7. Telegram remains disabled until the user explicitly enables it; revoke any token previously disclosed in a chat before use.
