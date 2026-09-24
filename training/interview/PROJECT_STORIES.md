# Project stories (STAR). Complete these after doing the work, with your own numbers

Each story needs: **one number from a run you did**, **one file path**, and **one thing you'd do differently**. Keep each under 2 minutes spoken.

## 1. Debugging: "35 of 40 buyers got a 500 with 145 tickets left" (M1 / incident 001)
- S: rehearsing a ticket drop on a Fastify + Prisma + Postgres API.
- T: reservations must never 500. Find out why they did.
- A: the Postgres log (not the app log) showed `could not serialize access due to concurrent update`. The isolation level (`Serializable`) turned the designed
  optimistic-lock path into aborts. You replaced it with a single conditional UPDATE + admission control. *(Your numbers: before ___ / after ___.)*
- R: ___ Learned: ___

## 2. Trade-off: "keep inventory in Postgres, not Redis" (S1 / T1)
- The alternative you rejected, the measurement that made Postgres good enough, and the trigger that would make you revisit it.

## 3. Incident: "Sold out with 480 tickets unsold" (incident 002)
- A silent failure with no errors. Which signal you'd add (a heartbeat plus a business invariant), and why "alert on errors" missed it.

## 4. Capacity / migration: "the QR queue that couldn't keep up" (incident 005)
- The arrival vs drain arithmetic, the concurrency default you didn't know about, and the decision to render on read instead.

## 5. Agent-caught (or agent-missed) bug (agentic/WORKFLOW.md)
- What the adversarial reviewer caught that the implementer's tests didn't, or what *you* caught that both agents missed. Be concrete: the file:line and the interleaving.
