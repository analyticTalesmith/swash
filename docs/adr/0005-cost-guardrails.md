# 0005: Cost guardrails so the free tier can't become a bill

**Status:** accepted, 2026-12-08 (spend-cap handler not built yet)

## Decision
Layered, cheapest first:
1. **Approval-only access.** No anonymous use of the tools.
2. **Cloud Run limits:** at most 3 instances, a 10-second timeout, CPU billed only during requests.
3. **Budget alerts** at 50%, 90% and 100% of a small monthly budget, published to Pub/Sub.
4. **Spend cap:** a small handler on that topic stops serving at 100%. Google's native budget spend caps are
   in preview; use them if available on the account, and keep the handler as the fallback.
5. **Rate limits** per user and client (to build).
6. No paid always-on services: no external load balancer, no Memorystore. Shared caching is tested in the local
   lab instead.

## Consequences
The worst case is the service pausing, not a surprise bill. Budget alerts lag actual spend by hours, which is
why the instance ceiling and rate limits come first.
