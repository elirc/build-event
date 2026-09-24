# Change request: "Presale codes for fan-club members"

> **From the PM:** For the TechConf drop, fan-club members get a 30-minute presale starting 09:30 using a personal presale code (one per member, emailed).
> Each code allows at most 4 tickets in total, across any number of orders. General sale opens at 10:00 as today. Presale buyers must not be
> able to exceed 4, even with two tabs. Organizers upload the codes as a CSV (up to 20,000 codes).

**Before any agent writes code, write down (≤ 1 page):**
1. **Where it belongs:** which existing files and modules change, and which new ones you create. (Look hard at `PromoCode` in `schema.prisma:353-371`. Is it the
   right model, or a trap?)
2. **Data changes:** new tables or columns, constraints, indexes. How is "≤ 4 tickets per code across orders" enforced *under concurrency* without adding
   a second hot row per tier? (Reuse curriculum 03's pattern. Don't re-derive it.)
3. **Sales window logic:** today the sales window is per tier (`salesStartAt`/`salesEndAt`, checked in `reservation.service.ts:69-70`). How do you express "presale
   09:30 to 10:00 with a code, general from 10:00" without breaking the existing check or the availability endpoint's `statusLabel`?
4. **Load:** 20,000 fan-club members at 09:30 is a mini-drop. What from M1/M3 applies? Does the waiting room need to know about presale?
5. **Held quantity accounting:** a presale code holds 4 in a PENDING order that expires. Does the code's usage count go back down? Who does that (hint: M2)?
6. **Tests** that prove it: list them (unit, integration, concurrency).
7. **The CSV upload:** 20k codes. Sync or async? Validation and idempotency if the organizer uploads the same file twice.

Then run the agentic workflow (`training/agentic/WORKFLOW.md`) with *your* placement as the spec. Compare with `_answers/navigation-change-request.md` afterwards.
