# Provider coverage and evidence trust

| Source | Built-in | Key | What the data prove | Important gaps |
| --- | --- | --- | --- | --- |
| DexScreener token profiles/boosts | Yes | No | A public promotion/profile and current pair data | Discovery incomplete, promotions may be paid |
| GeckoTerminal new pools | Yes | No | Recently indexed pools | Indexing delay, API paging, unindexed pools |
| GeckoTerminal pool trades | Yes | No | Last-page trade records and buy/sell USD volumes | Pagination and wallet identity; trades may be incomplete |
| PumpPortal | Optional WS | No | New Solana mint hints | Price may not yet exist, stream reliability untested |
| Solana RPC | Yes | Public URL or own | Mint authority, freeze authority, largest accounts | Top-holder sample not full holder database; LP lock not verified |
| GoPlus EVM | Optional | Varies | Third-party risk flags / holder count estimate | Not direct honeypot simulation or verified LP safety |
| StonkFun | External HTTPS feed contract | Your feed | Only validated fresh mint hints | **No first-party StonkFun API** |
| Social | External HTTPS feed contract | Your feed | Fresh ticker/mint hints | **No Facebook/X/Telegram monitoring**; spam not endorsement |
| External intelligence | External HTTPS endpoint | Your feed | Identity-bound claims, safety negatives | Positive security claims never independent proof |

**Rule:** Missing/null values stay unknown. Prices/boosts/transactions from the same feed are not automatically independent confirmations. When a data source is incomplete, the scanner should not claim a safety verification or proven profits.

## RC.5 direct sources
- StonkFun: official `GET https://www.stonkfun.me/api/v2/launches/recent?limit=100&order=desc`; parses launch mints only; report degraded/error if provider unavailable. Never trades.
- Bluesky (optional `BLUESKY_ENABLED=1`): public `app.bsky.feed.searchPosts`, exact mint detection; social mentions are **discovery hints only**. EVM chain unconfirmed, so additional verification is necessary.
- GoPlus Solana token security: automatic when `GOPLUS_ENABLED=1`; highlights risk flags and potential LP indicators but does not verify pool-specific locked LP or bot bundles.
- Facebook, X, private Telegram, Reddit: **not connected**, require compliant provider authorization or owner-provided lawful feeds.
- Telegram alert bot: code supported; bot creation and chat credentials are user-owned and must be configured via BotFather.

- Rugcheck Solana `/v1/tokens/{mint}/report`: creator identity, score, holder concentration, LP locked percentage and insider network indicators **if provided by API**. Not a substitute for independently verified specific-pool LP locks or a full bundler graph. Enabled by `RUGCHECK_ENABLED=1`.
