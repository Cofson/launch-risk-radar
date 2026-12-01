#!/usr/bin/env node
// Fail-closed release gate. Run after npm ci, not a substitute for dependency auditing.
import {readFile,access} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
const fail=(message)=>{console.error(`RELEASE BLOCKED: ${message}`);process.exitCode=1};
let lock;
try{lock=JSON.parse(await readFile('package-lock.json','utf8'))}catch{fail('Valid package-lock.json is missing. Generate it with npm install --package-lock-only ONLINE and commit it.');process.exit(1)}
const pkg=JSON.parse(await readFile('package.json','utf8'));
if(lock.lockfileVersion!==3||lock.name!==pkg.name||lock.version!==pkg.version)fail('package-lock.json metadata/version mismatch');
const root=lock.packages?.[''];
if(JSON.stringify(root?.dependencies||{})!==JSON.stringify(pkg.dependencies||{}))fail('Dependency declarations differ from lockfile');
for(const [name,record] of Object.entries(lock.packages||{})){
 if(!name)continue;
 if(!record?.integrity?.startsWith('sha512-')||!record.resolved?.startsWith('https://registry.npmjs.org/'))fail(`Invalid or missing verified npm integrity/resolution: ${name}`);
}
if(!process.exitCode)console.log('Release dependency lockfile integrity: PASS (structural; run npm audit separately)');
