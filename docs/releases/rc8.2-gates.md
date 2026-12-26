# RC.8.2 release verification (2026-12-01)

> Record from 1 December 2026. Since then `package-lock.json` was generated and committed, CI passes, and the lockfile workflow mentioned below was removed.

## Verified in this environment

- Source unpacked and exercised using Node.js 22, all built-in tests passed.
- `scripts/check-public-safety.mjs` passed known-pattern scan; it is not a security audit.
- Local server health/auth smoke verified separately (details in final report).
- Deterministic dependency release gating prepared: `npm ci` in CI and Docker, `release:gate` checks integrity/metadata, Dependabot configured.
- `.env.example` added with placeholders only; Telegram disabled until manually configured.

## Blocking steps requiring online npm registry / owned GitHub repository

- **Missing real package-lock.json**. `npm install --package-lock-only` failed with DNS EAI_AGAIN to registry.npmjs.org. DO NOT generate a fake lockfile.
- **Do not expect CI or Docker to pass before the lockfile is generated**. This is intentional fail-closed behavior.
- After publishing a GitHub repository, run workflow **Prepare reviewed dependency lockfile** from the Actions tab. Download its `verified-package-lock` artifact, review, and commit `package-lock.json`. Alternatively run `npm install --package-lock-only` locally online and commit.
- Once committed, verify `npm ci`, `npm run release:gate`, `npm run check:public`, `npm test`, `npm audit --omit=dev --audit-level=high`, CI Gitleaks history scan, and Docker build online.
- GitHub owner must enable **Private vulnerability reporting**, **push protection**, and repository branch rules; this cannot be set until a repo exists.
- Full Node.js deployment in Railway, live Neon failover/restart, provider-coverage and 7-day canary are still unverified for this source. Existing Railway Bun functions are different software.
- Previously shared Telegram token must be revoked via BotFather before use. Telegram delivery intentionally deferred.

Status: **experimental release source, NOT cleared as stable or production-audited**.
