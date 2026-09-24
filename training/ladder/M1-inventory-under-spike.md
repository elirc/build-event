# M1 (mid): inventory holds that survive a spike

**Context.** This is a **real bug on `main`**, not seeded. `drop-sim.mts reserve --buyers 40 --capacity 150` gives **5 ok / 35 HTTP 500**, and 145
tickets stay unsold. At 200 buyers, 3 succeed. The README's "Concurrency Strategy" section describes optimistic locking with jittered retries,
but the code never gets that far (`apps/api/src/services/reservation.service.ts`, `order-number.ts`).

**Ticket (from the tech lead).**
> Before the TechConf drop (8,000 tickets, ~50k people), reservations must degrade *gracefully*. Every buyer gets one of: 201 (held), 409 (sold
> out / not enough), or 503 with `Retry-After` (we're busy, retry). **Never** a 500, never an oversell, never a hold that isn't backed by a counter.
> Show me before/after numbers.

**Constraints**
- The schema can change only additively (expand/contract, curriculum 07). The API response for 201 stays the same.
- The hold timeout stays 10 min (`CHECKOUT_SESSION_TIMEOUT_MINUTES`, `packages/shared/src/constants/limits.ts:2`).
- Do the work through the agentic workflow in `training/agentic/WORKFLOW.md`.

**Definition of done**
- `drop-sim reserve` at 40 and 200 buyers: **0** 5xx, counters match orders (`[counter matches orders]`), and p95 for 409/503 answers < 1.5 s on your machine. Record before and after in the PR.
- An integration test with real Postgres: 50 concurrent reservations for capacity 20 → exactly 20 × 201, 30 × 409, `reservedCount = 20`.
- A second integration test: concurrent reservations for **two different events** both succeed.
- Order numbers no longer use `count(*)`.

**Explain before touching**
1. Run `drop-sim` on `main` and read the **Postgres log**. Which exact error dominates, and which line of `reservation.service.ts` makes it an error rather than a wait?
2. List every statement inside the reservation transaction. Which ones need to be in the transaction at all?
3. Compare three designs: (a) keep `Serializable` and retry P2034, (b) `SELECT … FOR UPDATE` then update, (c) a single conditional `UPDATE … WHERE available >= q`.
   For each: lock hold time, round trips, and behaviour at 200 concurrent buyers.
4. Where does the pool limit (P2028 "Unable to start a transaction") come from, and what should happen to request #201 when 200 are already waiting?
5. What's the smallest change that gets to "never 500"? What's the change you'd actually ship?

<details><summary>Hints</summary>

- `tx.$executeRaw` returns the affected row count.
- A per-process semaphore (in-flight cap below the pool size) plus a short queue wait is enough for this ticket. The waiting room is M3.
- Postgres `SEQUENCE` via `prisma.$queryRaw\`SELECT nextval('order_number_seq')\`` (created in a migration) is one clean order-number fix.
</details>

Answer: `training/_answers/ladder-M1.md` (and the reference patch `training/_answers/ladder-M1-reference.diff`)
