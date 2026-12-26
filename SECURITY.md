# Security policy

This is an experimental research application; it has **not** received an independent security audit. No trading or investment safety is guaranteed.

Report vulnerabilities privately through GitHub: on the repository page, open **Security → Report a vulnerability**. Do not disclose them in public issues. Never open issues or pull requests with credentials, wallet secrets, bot tokens or personal financial information.

- Keep the dashboard behind HTTPS; set a unique high-entropy password.
- Store database connection URIs, API tokens and bot/chat identifiers only in environment secrets. Do not commit `.env` or local application state.
- Rotate any credential previously disclosed in chat, tickets or Git history. Deleting it from a file is not revocation.
- Use a single writer while full-document persistence lacks a distributed lease.
- Security enrichment is **not a guarantee** of safety: unknown data never qualifies as verified BUY.
- Respect upstream API terms and rate limits.
- Run `npm run check:public` before making a release public.

## Deployment limitation
The public Node.js repository and any separately deployed Bun/Railway functions are independent builds. Passing CI for the Node.js repository does **not** verify an existing Railway deployment. Neither pool LP reports nor sampled bundler/deployer evidence certifies safe trading.
