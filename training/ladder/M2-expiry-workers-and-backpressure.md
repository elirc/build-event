# M2 (mid): start the expiry workers, and make them keep up after a drop

**Context.** This is a **real bug on `main`**. `jobs/expire-pending-orders.ts` and `jobs/release-seat-holds.ts` exist, but nothing imports them
(`git grep "jobs/" -- apps` is empty). Abandoned checkouts hold inventory forever. Even if they were started, the expiry job releases at most
`take: 100` orders per 60 s, one transaction per order (`expire-pending-orders.ts:17-24`).

**Ticket (from the tech lead).**
> After a drop, roughly 30% of checkouts are abandoned. For TechConf that's up to 2,400 holds expiring in the same 10-minute window.
> Those tickets must be back on sale within **2 minutes** of expiring, even with 3 API replicas and even if Redis is being hammered.

**Constraints**
- Workers run in their **own process** (`apps/api/src/worker.ts` + an npm script), not as an import side effect of the API.
- Safe with N worker replicas running at the same time (no double release; see curriculum 03 for the race, reuse it, don't re-learn it).
- The queue Redis must be `noeviction` (`docker-compose.yml:23` is `allkeys-lru` today). Explain the change in the PR.

**Definition of done**
- A `worker` entrypoint with graceful shutdown (`worker.close()` on SIGTERM) and an explicit `concurrency`.
- Expiry uses batched, claim-then-release SQL (e.g. `UPDATE "Order" … WHERE id IN (SELECT id … FOR UPDATE SKIP LOCKED LIMIT 500) RETURNING …`)
  and aggregates the tier decrements per tier.
- A heartbeat: `order_expiry_last_success` (a log line with a timestamp is acceptable, a metric is better) and a documented alert rule.
- Integration test: 2,000 expired pending orders across 3 tiers are all released in ≤ N batches, `reservedCount` ends exactly right, and two sweepers running concurrently don't double-release.

**Explain before touching**
1. What's the release **rate** you need (orders/s) to meet "back on sale within 2 min" for 2,400 holds? What rate does the current job give?
2. Why is a repeatable job every 60 s the wrong primitive for a 2-minute SLO? What would you use (a shorter interval, a delayed job per order, a DB sweeper)?
3. What happens to a job in flight when the worker pod is killed during a deploy? What makes it safe to re-run?
4. Which failure makes the whole mechanism **silent** (hint: incident 002), and what signal detects it?
5. Why do per-tier aggregated decrements matter for the hot tier row (incident 004)?

<details><summary>Hints</summary>

- `FOR UPDATE SKIP LOCKED` lets two sweepers split the work without blocking each other.
- `UPDATE "TicketTier" t SET "reservedCount" = t."reservedCount" - x.qty FROM (SELECT … GROUP BY "ticketTierId") x WHERE t.id = x."ticketTierId"`.
- Keep each batch transaction small (≤ 500 orders) so it doesn't hold tier-row locks for long during a live sale.
</details>

Answer: `training/_answers/ladder-M2.md`
