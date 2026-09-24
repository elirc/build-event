# Incident 005: tickets without QR codes for 10 minutes after purchase

**Branch:** `training/incidents/005-qr-queue-backlog` (one commit on top of `main`)
**Your job:** explain the delay with numbers, fix it, and decide what "healthy" means for this queue.

## Background
On `main`, `completeOrder` rendered QR codes inline in the Stripe webhook. In a rehearsal where 100 webhooks arrived together, webhook
transactions timed out:
```
PrismaClientKnownRequestError: Transaction already closed: A query cannot be executed on an expired transaction.
The timeout for this transaction was 5000 ms, however 7583 ms passed since the start of the transaction.   code: 'P2028'
```
PR #70 moved QR rendering to a BullMQ queue. The webhook errors went away.

## What on-call saw at the next drop (8,000 tickets, sold in about 5 minutes)
- Webhooks look healthy. There are no P2028s, and the webhook p50 is 533 ms.
- 10:03 onwards: support gets *"my ticket page shows an empty QR box"* and *"the confirmation email has no QR"*. The last complaints arrive around 10:15.
- Queue dashboard (`ticket-qr`):
```
time    waiting  active  completed  failed
10:01      310      1        640       0
10:03    2,140      1      2,300       0
10:05    4,180      1      4,020       0
10:08    2,050      1      6,900       0
10:11        0      0      8,000       0
```
- Redis for the queues: `used_memory` went up by about 30 MB during the drop **and never came back down**.
- A lab rehearsal (100 webhooks × 4 tickets, one API process):
```
100 webhooks (400 tickets): all acked after 8382ms; webhook p50=533ms p95=1313ms
  t+8390ms  tickets without QR: 303
  t+14462ms tickets without QR: 215
  t+20564ms tickets without QR: 130
  t+30704ms tickets without QR: 0
```

## Suspect PR #70: "move QR rendering off the Stripe webhook path"
```diff
+export const ticketQrQueue = new Queue<TicketQrJob>('ticket-qr', { connection });
+export const ticketQrWorker = new Worker<TicketQrJob>(
+  'ticket-qr',
+  async (job) => {
+    const ticket = await prisma.ticket.findUniqueOrThrow({ where: { id: job.data.ticketId } });
+    if (ticket.qrCodeDataUrl) return;
+    await qrService.generateAndStore(ticket);
+  },
+  { connection },
+);
```
```diff
-      const tickets = await prisma.ticket.findMany({ where: { orderId: order.id } });
-      await Promise.all(tickets.map((ticket) => qrService.generateAndStore(ticket)));
+      const tickets = await prisma.ticket.findMany({ where: { orderId: order.id }, select: { id: true } });
+      await ticketQrQueue.addBulk(
+        tickets.map((ticket) => ({
+          name: 'generate',
+          data: { ticketId: ticket.id },
+          opts: { attempts: 8, backoff: { type: 'fixed', delay: 500 } },
+        })),
+      );
```

## Questions to answer in writing
1. From the dashboard alone, compute the arrival rate, the drain rate and the peak backlog. Which setting caps the drain rate?
2. Where does this worker run, and what else shares its event loop and connection pool? Why does that matter when you raise concurrency?
3. Why did Redis memory stay high?
4. Was moving QR off the webhook the right call? Keep the move and fix the rest: concurrency, where the worker runs, retention, retry policy.
   Also answer: *does the QR need a queue at all?* (Look at what `generateTicketQR` actually encodes, then decide whether it could be rendered on read.)
5. Define an SLO for "ticket usable after payment" and the queue alerts that protect it.
