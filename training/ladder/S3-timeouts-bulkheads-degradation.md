# S3 (senior): a timeout budget, bulkheads and graceful degradation for Redis and Stripe

**Context.** Today nothing in the request path has a deliberate timeout. Stripe uses the SDK defaults (80 s, 1 retry: `plugins/stripe.ts`). Redis is
`maxRetriesPerRequest: null` (`plugins/redis.ts:7`), which means "wait forever". The Prisma pool is implicit and shared by every route
(`plugins/database.ts:5`). Incident 003 showed Stripe latency taking out check-in. Incident 002 showed Redis memory pressure silently killing queues.

**The ask (from the principal engineer).**
> Give every request path a latency budget and make every dependency call fit inside it. Decide, per feature, what we do when Redis or Stripe is
> slow: fail fast, degrade or queue. I want it as an ADR plus a small reference implementation for **one** path.

**Constraints**
- The client-facing timeout at the edge is 10 s. Browsers retry some requests on their own (think about idempotent vs non-idempotent routes).
- No new infrastructure beyond what exists (Postgres, Redis, Stripe). A library for circuit breaking is allowed.

**Your deliverable**
1. `training/ladder/S3-ADR.md`: the budget table per route (edge → Fastify → Prisma pool wait → query → Redis → Stripe), with retries counted *inside* the budget.
2. The bulkhead plan: separate pools or concurrency limiters for check-in, webhooks, checkout and browse, with sizes and the reasoning behind them.
3. The degradation matrix for Redis {slow, down, evicting} × {cache, rate limit, waiting room, queues} and Stripe {slow, erroring} × {checkout, webhook}.
4. A reference implementation for `POST /orders/:orderId/checkout` only: Stripe client timeout + a breaker + a pool-wait budget + 503 with `Retry-After`.
   Include a test using a fake Stripe that sleeps (reuse `drop-sim.mts checkout`), and before/after numbers.

**Explain before writing**
- Why do retries multiply across layers (client × edge × service × SDK)? Count the worst case for one checkout click today.
- A breaker opens on Stripe. What happens to holds that expire while payments can't be taken, and who decides whether to extend them?
- Which degradations are *product* decisions rather than engineering ones? Name the person who must approve each.

Answer: `training/_answers/ladder-S3.md`
