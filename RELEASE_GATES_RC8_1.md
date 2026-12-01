# RC.8.1 public-release gates — verified and pending

## Code changes confirmed locally

- [x] A1: Rugcheck `lpLockedPct` and `lpBurnedPct` interpreted as 0–100 percentage points, never guessed as 0–1 fractions. Invalid values rejected; regressions for 0/0.5/1/25/100.
- [x] A4: local unauthorized-request throttling (8 rejected requests per 15 minutes, per socket peer). This is **not** MFA or separate users. Use HTTPS ingress/identity-aware proxy for any public hosting.
- [x] A5: Node discovery polls one Gecko network per **minute** at default 60-second scanning, yielding about 4-minute *best-effort* rotation; cannot guarantee 2–5-minute launch detection or pre-DEX coverage.
- [x] A6: retained observed-multiplier reporting remains explicitly *sampled*, not tradable return or exhaustive universe.
- [x] A7: Telegram pending alerts expire at five minutes; missing or future timestamps fail closed. A deliberate new signal must be generated after bot setup.
- [x] A8: credential regex scan plus GitHub CI Gitleaks full-history scan gate (the external Gitleaks image cannot be run offline).
- [x] A9: bounded per-request 429/502/503/504 retry with Retry-After honoring and 4s cap; still not a global provider circuit breaker or rate-plan certification.
- [x] A10: BUY/PRE-BUY remain blocked when security verification is incomplete; watch-only wording.
- [x] A11: SECURITY.md provides GitHub private vulnerability reporting steps, which the repository owner must enable in GitHub settings.
- [x] A12: dashboard and package version labelled RC.8.1.
- [x] A2 partial: added local persistence reopen test and manual live integration smoke script; Postgres advisory lock prevents multiple Node worker writers from overwriting shared JSONB state.

## Blockers NOT VERIFIED — do not call stable or security-audited

- [ ] A3 **lockfile / dependency supply chain**: `package-lock.json` could not be generated because npm registry DNS is unavailable in build container; Railway account also disallowed provisioning a separate temporary build worker. CI/Docker intentionally retain `npm install`, as `npm ci` without lockfile would fail. **Online release action:** `npm install --package-lock-only`, commit reviewed `package-lock.json`, replace `npm install` with `npm ci` in CI/Docker, then run `npm audit --omit=dev --audit-level=high` and Gitleaks scan on all commits.
- [ ] A2 live Postgres reconnect/restart, multi-instance deployment, actual provider schema, Telegram delivery and HTTP production deployment of *this Node code* not end-to-end tested. Existing Railway Bun functions are separate software.
- [ ] A4 optional MFA and user-specific login: use OAuth/SSO or proxy before multiple users are invited. IP throttling alone is not sufficient for public multi-user SaaS.
- [ ] A5 true pre-DEX indexing / 2–5 minute guaranteed coverage not established; benchmark observed launch delay by chain.
- [ ] A8 external Git history scan not locally executed; GitHub CI must run it after a repo exists. Owner must enable push protection.
- [ ] A11 enable private vulnerability reporting in GitHub settings after repo creation.
- [ ] Live seven-day canary / missed signal and error statistics cannot be fully validated in one offline session.
- [ ] Rotate any previously shared Telegram and dashboard secrets before public access. Rotating an already exposed secret cannot be done by editing repository files.

**Decision:** Source fixes are suitable for a *conditional experimental release review*, but a production/stable badge or claim all red flags are closed would be inaccurate.
