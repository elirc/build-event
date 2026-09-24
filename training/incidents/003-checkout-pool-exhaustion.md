# Incident 003: Stripe got slow, and so did the venue doors

**Branch:** `training/incidents/003-checkout-pool-exhaustion` (one commit on top of `main`)
**Your job:** explain why a slow **payment provider** made **every** endpoint slow, including ones that never call Stripe. Fix it and write the postmortem.

## What on-call saw (Saturday)
- 14:05 to 14:40: Stripe's status page says *"Elevated API latency in the PaymentIntents API"*. p50 is about 1.5 s and p99 about 3 s.
- In the same window:
  - Buyers on the Jazz Night checkout page: "Pay" spins, then fails.
  - **TechConf door staff (a different event, which only scans tickets)** report the scanner showing *"Network error. Please try again."* on most scans. The queue outside reaches 40 minutes.
  - `GET /events` (the home page) p95 goes from 96 ms to **10 s**.
- API error logs (1,900 in 35 minutes, all from different routes):
```
PrismaClientKnownRequestError: Timed out fetching a new connection from the connection pool.
More info: http://pris.ly/d/connection-pool (Current connection pool timeout: 10, connection limit: 5)
  code: 'P2024'   route: GET /api/v1/events
  code: 'P2024'   route: POST /api/v1/events/:eventId/checkin
  code: 'P2024'   route: POST /api/v1/orders/:orderId/checkout
  code: 'P2024'   route: POST /api/v1/webhooks/stripe
```
- Postgres itself was healthy: CPU at 12%, no slow queries, 5 connections from the API (most `idle in transaction`).

A staging rehearsal with a fake Stripe (`drop-sim.mts checkout`, 5-connection pool, 20 unrelated readers) reproduced it:
```
                                  main                          PR #64
fake Stripe 1.5 s, 20 checkouts   reads p95 440 ms              reads p95 6,266 ms
fake Stripe 3.0 s, 40 checkouts   reads p95 96 ms, 0 errors     reads p95 10,038 ms, 20 of 78 reads P2024
                                  checkouts 40/40 ok            checkouts 20/40 failed P2024
```

## Suspect PR #64: "lock order row while creating the PaymentIntent"
```diff
+      // Double-clicks on "Pay" were creating two PaymentIntents for one order.
+      // Lock the order row so only one request creates the intent and binds it.
+      return prisma.$transaction(
+        async (tx) => {
+          const [locked] = await tx.$queryRaw<...>`
+            SELECT "stripePaymentIntentId" FROM "Order" WHERE id = ${orderId} FOR UPDATE`;
+          if (locked?.stripePaymentIntentId) {
+            const existing = await stripe.paymentIntents.retrieve(locked.stripePaymentIntentId);
+            return { clientSecret: existing.client_secret };
+          }
+          const paymentIntent = await stripe.paymentIntents.create({ ... });
+          await tx.order.update({ where: { id: orderId }, data: { stripePaymentIntentId: paymentIntent.id } });
+          return { clientSecret: paymentIntent.client_secret };
+        },
+        // Stripe can be slow during on-sales; give it room instead of failing the buyer.
+        { timeout: 20_000, maxWait: 10_000 },
+      );
```

## Questions to answer in writing
1. Where is the connection limit of 5 set? (Hint: it's not in `.env.example`.) How many checkouts can be *in Stripe* at once before a scanner request has to wait?
2. Do the arithmetic: with Stripe at p50 1.5 s and a 5-connection pool, what's the maximum checkout throughput per API instance under PR #64? What was it on `main`?
3. Why is the webhook route in the error list, and what does Stripe do when your webhook returns 500 or times out? Does that make the incident better or worse?
4. PR #64 was solving a real problem. Solve it **without** holding a DB connection across a network call. (Curriculum page 02 covers the idempotency half. Your answer should focus on the resource half.)
5. What *bulkheads* would have kept check-in working even if checkout was completely stuck?
