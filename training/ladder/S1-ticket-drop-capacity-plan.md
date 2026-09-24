# S1 (senior): the 50k-user ticket drop, as a design doc with a capacity plan

**Context.** TechConf sells 8,000 tickets (3 tiers) at 10:00:00. Marketing expects about 50,000 people online at T0. Today's system:
one Fastify API (`apps/api`), Postgres with inventory as counters on `TicketTier`, Redis shared by BullMQ and (soon) caching, Stripe PaymentIntents,
and a 10-minute hold (`CHECKOUT_SESSION_TIMEOUT_MINUTES`). The rehearsals you ran (M1, M4, incidents 001 to 005) are your evidence.

**The ask (from the VP Engineering).**
> Write the design doc for drop day. I want a capacity plan with numbers, what we build before the date, what we switch on during the sale, and how we degrade.
> I'll ask "what happens if X is slow" for X in {Postgres, Redis, Stripe, our own API}.

**Constraints**
- Six weeks and two engineers. No re-platforming (no Kafka, no new database). Managed Postgres and Redis are fine. A CDN is available.
- Fairness: first-come-first-served *within reason*. Bots must not get 40% of the tickets.
- Zero oversell. Holds must be released within 2 minutes of expiry (M2).

**Your deliverable** (`training/ladder/S1-DESIGN.md`, ≤ 4 pages)
1. **Load model:** requests/s per route at T0 to T0+10 min, from stated assumptions (use M4's numbers).
2. **Capacity plan:** API instances, pool size per instance, Postgres `max_connections` / PgBouncer, Redis memory per role, and the queue worker count.
   Show the Little's-law arithmetic. Say which number you're least sure of and how you'd measure it.
3. **Admission:** the waiting room (M3) and how the admitted-rate target is derived from the *measured* reserve throughput (M1).
4. **Inventory:** keep counters in Postgres (M1) or move holds to Redis (`DECRBY` + Lua) with Postgres as the ledger? Pick one and defend it against the other.
5. **Degradation matrix:** for each dependency being slow or down, list the user-visible behaviour, the automatic action (breaker, shed, fail open or closed) and the operator runbook step.
6. **Rollout and rehearsal:** the load-test schedule, the kill switches (feature flags), and the go/no-go criteria for 09:30 on the day.
7. **What you're explicitly not doing** and why.

**Explain before writing**
- Which single resource saturates first in today's system, based on *your* measurements rather than intuition? What's the second?
- Where is the fairness boundary (the waiting-room queue order vs the reserve-row lock order)? What does a bot with 500 accounts do to each?
- Your plan relies on the CDN for availability. What's the worst staleness a buyer can see, and what's the business cost?

Answer (reference design + rubric): `training/_answers/ladder-S1.md`
