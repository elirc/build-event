/**
 * Sealed repro for incident 005. Run inside a worktree (imports that tree's code):
 *   REDIS_URL=redis://127.0.0.1:6392 DATABASE_URL=... node --import tsx training/_answers/tools/inc005-qr-drain.mts 100
 * Simulates N payment_intent.succeeded webhooks (4 tickets each) arriving at once, then measures
 * how long until every ticket has a QR code. Works on main (inline QR) and on the incident branch (queued QR).
 */
import { PrismaClient } from '@prisma/client';
import { createReservationService } from '../../../apps/api/src/services/reservation.service.js';
import { createOrderService } from '../../../apps/api/src/services/order.service.js';

const orders = Number(process.argv[2] ?? 100);
const prisma = new PrismaClient();
const run = `sim-qr-${Date.now().toString(36)}`;
const org = await prisma.user.create({ data: { email: `${run}-org@example.com`, passwordHash: 'x', firstName: 'O', lastName: 'O', role: 'ORGANIZER' } });
const now = Date.now();
const event = await prisma.event.create({
  data: {
    title: run, slug: run, description: 'qr', category: 'CONCERT', status: 'PUBLISHED',
    startsAt: new Date(now + 30 * 86400_000), endsAt: new Date(now + 31 * 86400_000), timezone: 'UTC',
    venueName: 'V', venueAddress: 'A', venueCity: 'C', venueCapacity: orders * 4, organizerId: org.id,
    ticketTiers: { create: [{ name: 'GA', price: 50, totalCapacity: orders * 4, maxPerOrder: 4, salesStartAt: new Date(now - 60_000), salesEndAt: new Date(now + 20 * 86400_000) }] },
  },
  include: { ticketTiers: true },
});
await prisma.user.createMany({ data: Array.from({ length: orders }, (_, i) => ({ email: `${run}-b${i}@example.com`, passwordHash: 'x', firstName: 'B', lastName: String(i) })) });
const users = await prisma.user.findMany({ where: { email: { startsWith: `${run}-b` } } });
const reservation = createReservationService(prisma);
const pending = [];
for (const u of users) pending.push(await reservation.reserveTickets({ userId: u.id, eventId: event.id, items: [{ tierId: event.ticketTiers[0].id, quantity: 4 }] }));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const orderService = createOrderService(prisma, {} as any);
const t0 = performance.now();
const webhookMs: number[] = [];
// Webhooks arrive faster than we handle them; model 8 concurrent deliveries (one API instance's worth).
const inbox = [...pending];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let o = inbox.shift(); o; o = inbox.shift()) {
    const s = performance.now();
    await orderService.completeOrder(o);
    webhookMs.push(performance.now() - s);
  }
}));
const acked = performance.now() - t0;
webhookMs.sort((a, b) => a - b);
console.log(`${orders} webhooks (${orders * 4} tickets): all acked after ${Math.round(acked)}ms; webhook p50=${Math.round(webhookMs[Math.floor(orders / 2)])}ms p95=${Math.round(webhookMs[Math.floor(orders * 0.95)])}ms`);

for (;;) {
  const missing = await prisma.ticket.count({ where: { eventId: event.id, qrCodeDataUrl: null } });
  const elapsed = Math.round(performance.now() - t0);
  console.log(`  t+${elapsed}ms tickets without QR: ${missing}`);
  if (missing === 0 || elapsed > 180_000) break;
  await new Promise((r) => setTimeout(r, 2000));
}
process.exit(0);
