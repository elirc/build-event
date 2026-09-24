# Before your first production change to buildevent

1. **The inventory invariant is the whole business.** `soldCount + reservedCount ≤ totalCapacity` on every `TicketTier`, and `reservedCount` must equal the sum of
   PENDING order quantities for that tier. Any change that touches orders, holds, webhooks or expiry must say, in the PR, how it keeps both. `drop-sim.mts`
   prints `[counter matches orders]` or `[COUNTER DRIFT]`. Run it.
2. **The hot row.** Every buyer of a tier writes the same `TicketTier` row. Adding *anything* to a transaction that touches that row makes every buyer wait longer
   (incidents 001 and 004). Adding a write to that row on a read path serializes the read path.
3. **What's real and what's a demo.** Real: reserve, checkout (API side), webhook completion, QR signing, check-in. Not real or not running: expiry and seat-hold workers
   (never started), the Stripe signature check on real payloads (re-serialized body), the web checkout page (no `clientSecret`), the Reserve button (no handler),
   My Tickets and event availability (silent demo-data fallbacks), seat holds (not linked to orders), promo codes (no code path). Don't "fix one line" in
   a flow you assumed worked. Check first.
4. **Every outbound call needs a timeout, and nothing waits on the network inside a transaction.** Stripe has an 80 s default, Redis waits forever, and the pool is 5 on
   2 vCPU. See incident 003 before touching `order.service.ts`.
5. **Redis has two jobs with opposite needs.** Queues need `noeviction`. A cache needs eviction. Today there's one instance with `allkeys-lru` (incident 002).
6. **Local loop:** `npm ci` → `npm run build -w @ticketing/shared -w @ticketing/ticket-renderer` → `prisma db push` → `npm run typecheck` →
   `npx vitest run` (in `apps/api`) → `node --import tsx training/tools/drop-sim.mts reserve …` for anything on the purchase path. Typecheck alone proves little here.
7. **The working tree may hold someone's uncommitted work** (right now: check-in and order-service changes plus `apps/api/tests/order-checkin.test.ts`). Branch or
   worktree from `HEAD`, never `git stash` or `checkout` over it.
8. **Error semantics:** `AppError(status, code)` is the contract with the web client. Anything else becomes a 500. For drop-day paths, decide the status on purpose:
   409 (definitive no), 503 + Retry-After (try later), 429 (slow down).
