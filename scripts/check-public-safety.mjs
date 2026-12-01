#!/usr/bin/env node
// Conservative publish-time check for accidental credentials and deployment-specific data.
// This is defense in depth, not a replacement for GitHub secret scanning or a code audit.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = process.cwd();
const ignoredDirs = new Set(['.git', 'node_modules', 'data', '.cache', 'coverage', 'dist', 'build']);
const ignoredFiles = new Set(['package-lock.json']);
const extensions = /\.(?:md|js|mjs|ts|json|yml|yaml|example|html|sql|toml|sh)$/i;
const checks = [
  ['embedded PostgreSQL connection URI', /postgres(?:ql)?:\/\/[^\s"'<>]+:[^\s"'<>]+@[^\s"'<>]+/i],
  ['Telegram Bot API credential', /\b\d{8,11}:[A-Za-z0-9_-]{30,}\b/],
  ['private key header', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
  ['hosted Railway service domain', /https?:\/\/[a-z0-9-]+\.up\.railway\.app/i],
  ['account-specific Neon project identifier', /\bblue-unit-\d+\b/i],
  ['account-specific Railway UUID', /\b(?:[0-9a-f]{8}-){1}[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/i],
  ['nonempty .env-style secret', /^(?:DASHBOARD_PASSWORD|TELEGRAM_BOT_TOKEN|DATABASE_URL|ETHERSCAN_API_KEY|RUGCHECK_API_TOKEN|GOPLUS_ACCESS_TOKEN|SCANNER_SHARED_SECRET)=\S{8,}\s*$/m],
];
const violations = [];
function scan(dir) {
  for (const entry of readdirSync(dir, { withFileTypes:true })) {
    if (entry.isDirectory()) { if (!ignoredDirs.has(entry.name)) scan(join(dir,entry.name)); continue; }
    if (!entry.isFile()) continue;
    const name = relative(root,join(dir,entry.name));
    if (entry.name.startsWith('.env') && entry.name !== '.env.example') {violations.push(`${name}: forbidden environment file`); continue;}
    if (ignoredFiles.has(entry.name) || (!extensions.test(entry.name) && !['Dockerfile','LICENSE','.gitignore','.dockerignore'].includes(entry.name))) continue;
    const content = readFileSync(join(dir,entry.name),'utf8');
    // Do not scan this script for the patterns that it intentionally declares.
    if (name === 'scripts/check-public-safety.mjs') continue;
    for (const [label,pattern] of checks) if(pattern.test(content)) violations.push(`${name}: ${label}`);
  }
}
scan(root);
if (violations.length) {
 console.error('Public release safety checks failed:\n' + violations.map(x=>` - ${x}`).join('\n'));
 process.exitCode = 1;
} else console.log('Public release safety checks passed (heuristics only).');
