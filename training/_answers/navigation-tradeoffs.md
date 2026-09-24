# SEALED: navigation "Why?" drills, reference answers

## T1. Counters on TicketTier
Problem: sell N identical GA tickets without overselling. **Naive:** read the available count, then insert an order (check-then-act, oversells). **Options:** A) counters on the tier row
with a conditional update; B) pre-created N ticket rows, each claimed with `UPDATE … WHERE status='AVAILABLE' … FOR UPDATE SKIP LOCKED LIMIT q`; C) counters in Redis
(`DECRBY` via Lua) with Postgres as the ledger. **Trade-offs:** A is simple with one row, but that row is a hot spot, so throughput is bounded by the row-lock hold time. B spreads
contention across N rows (SKIP LOCKED means buyers don't wait on each other) at the cost of N rows per tier and a heavier claim. C is fastest, but has two sources of
truth and needs reconciliation. **Choice:** A is right for GA at this scale *if* the transaction is short (M1). **Failure modes:** hot-row latency (incidents 001, 004), drift between the counter
and orders (the `drop-sim` invariant). **Tested by:** the concurrent integration test. **Monitored by:** reserve p95, lock waits, and an invariant check. **Revisit when:** measured row throughput <
the required admitted rate, or when reserved seating (seats are naturally rows, so B) becomes the main product.

## T2. The 10-minute hold
It buys a guaranteed ticket while the buyer types card details (conversion). It costs inventory: with 30% abandonment and a 10-min hold, up to 30% of stock is
"sold out" for 10 min + the sweep lag. Shorter holds (5 min) return stock faster but fail slow payers (3DS challenges take minutes). Longer holds favour scalpers holding
stock. **Choice:** 10 min + an extension only for an in-flight payment (PaymentIntent `processing`). **Failure modes:** expiry not running (M2, incident 002), a paid order
expired by the sweeper while the webhook is delayed (S3). **Monitor:** held-but-expired count, and sweep lag. **Revisit:** conversion data by hold length.

## T3. Signed QR
With an online DB check, the signature mainly (a) rejects garbage without a DB hit (cheap filtering) and (b) binds `eid`, so a ticket shows the wrong-event error early.
Its real value is **offline verification**, and HS256 can't provide that safely, because a verifier holds the signing key and can forge. An opaque random code (≥ 128 bits) +
an online lookup is *equally secure online* and simpler. **Choice for this repo:** keep a signed token, but move to ES256 + `kid` (S2). **Revisit:** if offline scanning is dropped,
go back to opaque codes.

## T4. BullMQ repeatable vs DB sweeper
The queue adds scheduling across replicas (one runner per tick) and a retry/visibility UI. It also adds a *second* place where state can be lost (eviction, flush,
misconfig) for a job whose only input is Postgres. A DB sweeper (every 5 to 10 s, `SKIP LOCKED` batches, a heartbeat row) needs no Redis and is naturally
idempotent. **Choice:** the DB sweeper for expiry. Keep BullMQ for genuinely async side effects (email, QR if not rendered on read). **Revisit:** if sweeps get expensive
(then use an index on `(status, "expiresAt")`, which already exists via `@@index([status])` and `@@index([expiresAt])`, so check the plan).

## T5. ISR + demo fallbacks
`revalidate: 10` means one origin fetch per page per 10 s per region, which protects the API. Availability that's 10 s stale on the page is acceptable *if* reserve is the authority.
The demo fallback is a **correctness bug disguised as resilience**. During an outage it renders fabricated tiers and prices as purchasable, and the page returns 200,
so monitors stay green. **Better:** render "availability temporarily unavailable" with a retry, and emit an error metric. Keep demo data for Storybook and tests only.
