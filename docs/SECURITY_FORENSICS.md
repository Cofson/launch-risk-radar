# LP, creator, and bundle forensics — evidence contract

This document states what the scanner observes and what it **cannot** prove. An absent risk is not a confirmed safe asset.

| Evidence | Implemented source | What is known | What remains unknown |
| --- | --- | --- | --- |
| Pool LP lock or burn | Rugcheck `markets[]` exact matching pool key | Provider's pool-matched lock/burn percentage, if supplied | On-chain lock controls, reserve withdrawals, lock expiry not supplied, upgradeable pool controls |
| Token-wide LP statistics | Rugcheck `lpLockedPct`, GoPlus LP holders | Token-level indicators | Whether the *selected* pool is protected |
| Deployer history, Solana | Rugcheck `creator`, bounded `creatorTokens` | Reported creator and sample of prior rugged launches | Linked funding wallets, undisclosed contracts, full launch history |
| Same-slot and funding clusters, Solana | `getSignaturesForAddress(pool)` + `getTransaction(jsonParsed)` | A bounded sample of transaction signers, Solana system transfers and overlapping slots | Private builder bundle membership, all early buys, full first block |
| EVM deployer | Etherscan V2 contract creation and bounded native history (optional API key) | Contract-creator address and visible funding senders | Internal transactions, cross-chain funding, proxy deployers, private orderflow |
| Holder concentration | Solana RPC largest token accounts grouped by owner | Concentration in observed token accounts | Beneficial owners across multiple wallets, vesting and exchange ownership |
| Contract controls | Solana RPC mint/freeze authority; GoPlus | Provider/RPC-disclosed permissions | Upgradeable program governance, emergency controls, hidden trust relationships |

## Risk decision

- **Critical observed:** flagged in `critical` and candidate signal suppressed.
- **UNKNOWN / PARTIAL:** never promoted to security-verified BUY.
- A common wallet funder or same-slot transactions are **coordination indicators**, not proof of manipulation. A clean indicator does not clear risk.
- `MAX_FORENSICS_PER_SCAN` caps RPC usage, so candidates beyond the cap may lack forensic evidence in that pass.
- Retain mint and pool separately; Rugcheck market LP matching **must** identify the exact pool address.
- Liquidity changes and holder growth are independent only when sourced from distinct measurements, not duplicated copy of a single provider event.

## Validation plan

1. Supply a dedicated Solana RPC endpoint, Rugcheck access if required, Etherscan V2 key for EVM, and configure provider rate limits.
2. Replay labelled rug-pull cases and clean-token cases through these modules; measure false positives/negatives.
3. Independently verify pool-lock programs and owner privileges before enabling any 'security verified' status.
4. Benchmark 5-minute and 60-second polling costs and capture dropped tokens, rate limits and delayed alerts.
5. Only then consider stricter BUY-level criteria; current code deliberately defaults `verified=false`.
