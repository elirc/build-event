# Incident 002: "Sold out" with 480 tickets unsold

**Branch:** `training/incidents/002-redis-cache-eviction` (two commits on top of `main`: PR #52, then PR #57)
**Your job:** root cause, the evidence chain, the fix, and a monitor that would have paged someone 20 hours earlier.

## Timeline (all times local)
- **Mon:** PR #52 *"start BullMQ expiry workers with the API process"* ships. From then on, `order-expiry` logs `completed` every 60 s and abandoned checkouts are released after 10 min. Everyone is happy.
- **Wed:** PR #57 *"cache public event reads in Redis"* ships. Event pages get faster.
- **Thu 18:30:** marketing sends the drop announcement to 380k people. Every link has per-recipient tracking: `…/events?limit=20&utm_source=email&utm_campaign=drop&utm_id=<recipient>`.
- **Fri 10:00:** the drop opens. At **10:22**, support escalates: *"TechConf GA shows **Sold out**, but the organizer dashboard says 1,020 of 1,500 sold."*

## What on-call collected at 10:30
```sql
SELECT status, count(*), min("expiresAt") FROM "Order" WHERE "eventId" = 'cm1techconf' GROUP BY status;
--  COMPLETED | 1020 |
--  PENDING   |  480 | 2026-09-25 10:01:13      <- expiresAt 29 minutes ago, still PENDING
SELECT "totalCapacity", "soldCount", "reservedCount" FROM "TicketTier" WHERE id = 'cm1techconf-ga';
--  1500 | 1020 | 480
```
API logs, filtered to `order-expiry`:
```
Thu 18:41:00 {"queue":"order-expiry","job":"repeat:check-expired","msg":"completed"}
Thu 18:42:00 {"queue":"order-expiry","job":"repeat:check-expired","msg":"completed"}
(no order-expiry lines after this)
```
There are no errors, no crashes and no restarts. `GET /healthz` doesn't exist. The API pods have been up since Wed.

Redis (managed instance, `maxmemory 256mb`, config copied from `docker-compose.yml`):
```
used_memory_human:256.00M        (flat since Thu ~18:40)
evicted_keys:1904332             (was 0 on Thu morning)
keyspace db0: keys=1.87M
```
The last clue came at 10:41. An engineer restarted one API pod "to see if it helps". Pending orders on that pod's side began expiring again,
and 180 tickets came back on sale. The lines stopped again at 11:03.

## Suspect PR #57 (excerpt)
```diff
+  async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
+    const hit = await fastify.redis.get(key);
+    if (hit) return JSON.parse(hit) as T;
+    const value = await load();
+    await fastify.redis.set(key, JSON.stringify(value));
+    return value;
+  }
   fastify.get('/events', async (request) => {
     const query = eventSearchSchema.parse(request.query);
-    return eventService.findPublished(query);
+    return cached(`cache:events:list:${request.url}`, () => eventService.findPublished(query));
   });
```

## Questions to answer in writing
1. Draw the causal chain from the marketing email to "Sold out". Every arrow needs a file, config line or log line as evidence.
2. Why did nothing error? Why did restarting a pod help for exactly ~20 minutes?
3. There are two defects here, one in PR #57 and one that has been on `main` since the first commit. Name both. Which one is the *root* cause?
4. Fix both. Then list the **three signals** you'd alert on so this can't be silent again.
5. The organizer asks, "can you just flush Redis?" Say what that would do to the queues, the cache and the drop.

Repro hint: you can reproduce this on a laptop in about 2 minutes with a Redis capped at a few MB. Build the harness yourself before you read the sealed one.
