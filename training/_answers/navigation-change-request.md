# SEALED: presale codes, reference placement

1. **Where:** a new `PresaleCode` model (not `PromoCode`). `PromoCode` is a *discount* (`discountType`, `discountValue`, `currentUses`) with no code path at all.
   Overloading it would mix pricing with access control and inherit its unused `currentUses` counter, which is a race waiting to happen. Files:
   `schema.prisma` (+ a migration; note that `.gitignore` excludes migrations today), `packages/shared/src/schemas/order.schemas.ts` (an optional `presaleCode` on
   `reserveTicketsSchema`), `reservation.service.ts` (the window + code check), a new `routes/presale.routes.ts` (CSV upload, organizer only, `requireEventAccess('edit')`),
   a new `services/presale.service.ts`, and `event.service.ts` (`statusLabel` "Presale until 10:00").
2. **Data:** `PresaleCode(id, eventId, codeHash @unique, maxTickets Int @default(4), usedTickets Int @default(0), memberEmail?)`, plus `Order.presaleCodeId?`.
   The "≤ 4 across orders" rule is a **conditional update on the code row**: `UPDATE "PresaleCode" SET "usedTickets" = "usedTickets" + q WHERE id = $1 AND "usedTickets" + q <= "maxTickets"`,
   in the **same transaction** as the tier decrement. That's the same pattern as M1 (curriculum 03). Each code row is touched only by its owner (and their tabs), so it's
   *not* a new hot row. The tier row stays the only shared hot spot. Store a **hash** of the code, never the code itself.
3. **Window:** add `presaleStartAt DateTime?` to `TicketTier` (expand-only) or to `Event`. Rule: `now ≥ salesStartAt` → general. `presaleStartAt ≤ now < salesStartAt` → requires
   a valid code. The existing check at `reservation.service.ts:69` becomes a small pure function `saleWindow(tier, now, hasCode)` with unit tests.
   Availability's `isPurchasable` gains a `presaleOnly` flag. That's an additive field, so old clients keep working (curriculum 07 for the column).
4. **Load:** 20k members at 09:30 is a drop. Reuse M1's admission cap and M3's waiting room (it keys on event, so a presale is just an earlier queue opening with a code gate).
   Validate the code *before* taking the tier-row lock (a cheap indexed lookup by hash), so invalid codes never touch the hot row.
5. **Held quantity:** when a PENDING presale order expires, `usedTickets` must be decremented in the **same claim transaction** as the tier release (M2's sweeper SQL
   gets one more aggregated UPDATE). If you forget, abandoned presale checkouts permanently burn members' allowance, and support has to handle every one of them.
6. **Tests:** a unit test for `saleWindow`. Integration: code + 4 tickets ok, and a 5th → 409 `PRESALE_LIMIT`. **Concurrency:** 2 tabs × 3 tickets at once → exactly one succeeds.
   Expiry restores `usedTickets`. Before 09:30 → 400. At 10:00 no code is required. An invalid code doesn't change `TicketTier.version`.
7. **CSV upload:** 20k rows is async. Upload → store the file → a job validates and inserts with `createMany({ skipDuplicates: true })` in chunks of 1k → returns a report
   (inserted/duplicates/invalid). Re-uploading the same file is idempotent via `codeHash @unique` + skipDuplicates. Emailing codes is a separate job, never inline.
