# Incident 004: the availability endpoint got 3× slower on a read-only page

**Branch:** `training/incidents/004-availability-hot-row` (one commit on top of `main`, which includes a schema change: run `prisma db push`)
**Your job:** explain why a harmless-looking analytics counter slowed a *read* endpoint and cut per-instance throughput by two thirds. Fix it without losing the product feature.

## What on-call saw
PR #66 shipped a "1,240 people looking right now" widget for organizers. The next morning's pre-sale rehearsal (60 clients polling one event's
availability, as the new countdown widget does every few seconds, 9-connection pool):

```
                                   main (yesterday)          after PR #66
GET /events/:id/availability       972 req/s                 334 req/s
  p50 / p95                        47 ms / 136 ms            167 ms / 281 ms
with 100 buyers reserving at the same time (and the reserve fix from ladder M1 applied):
  availability p50 / p95           51 ms / 99 ms             301 ms / 570 ms
```
Postgres (`pg_stat_activity`, sampled once per second during the run):
```
wait_event_type:wait_event   count
Lock:transactionid           2
Lock:tuple                   1
CPU:-                        1
```
`pg_stat_user_tables` for `TicketTier` after one 12-second run: `n_tup_upd = 10,648` (the event has **1** active tier).

Nobody changed indexes. The query plans for the availability `SELECT` haven't changed. There are no errors.

## Suspect PR #66: "demand signal (viewCount) on ticket tiers"
```diff
 model TicketTier {
   ...
   version  Int     @default(0)
+
+  // Demand signal for the organizer dashboard ("1,240 people looking right now").
+  viewCount Int @default(0)
```
```diff
     async getAvailability(eventId: string) {
+      // Count every availability check as a "view" for the demand widget.
+      // Deliberately does not bump `version`, so it cannot cause optimistic-lock conflicts.
+      await prisma.ticketTier.updateMany({
+        where: { eventId, isActive: true },
+        data: { viewCount: { increment: 1 } },
+      });
+
       const tiers = await prisma.ticketTier.findMany({
```

## Questions to answer in writing
1. The PR comment says it can't cause optimistic-lock conflicts. Is that true? Explain what it *does* conflict with, using the lock types you see in `pg_stat_activity`.
2. Why does latency go up even with **zero** buyers, when there's no other writer? What is being serialized?
3. `n_tup_upd = 10,648` on a one-row table in 12 s. What does that do to the table and its indexes over a 2-hour on-sale (think MVCC, HOT updates, autovacuum)?
4. The organizer still wants the widget. Design two alternatives that keep the number approximately right without writing to the inventory row. Say which you'd ship and why.
5. Which dashboards or alerts would have caught this in the canary, before the rehearsal?
