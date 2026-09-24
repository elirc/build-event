/**
 * drop-sim: a tiny, in-process "ticket drop" simulator for the B04 lab.
 *
 * It calls the real service code in apps/api/src against a real Postgres, so you
 * can watch contention, retries and pool exhaustion without Redis, Stripe or k6.
 * It is NOT a load test of the HTTP stack (use training/load/drop.k6.js for that).
 *
 * Usage (from the repo root or an incident worktree that has node_modules):
 *   DATABASE_URL=postgresql://...  npx tsx training/tools/drop-sim.mts reserve  --buyers 200 --capacity 150 --pool 9
 *   DATABASE_URL=postgresql://...  npx tsx training/tools/drop-sim.mts reserve  --buyers 200 --capacity 150 --pollers 40
 *   DATABASE_URL=postgresql://...  npx tsx training/tools/drop-sim.mts browse   --pollers 60 --seconds 10 --pool 9
 *   DATABASE_URL=postgresql://...  npx tsx training/tools/drop-sim.mts checkout --buyers 20 --stripe-ms 1500 --readers 40 --pool 5
 *
 * Every run creates its own event/tier/users (prefixed "sim-") so runs don't interfere.
 * Clean up with:  npx tsx training/tools/drop-sim.mts cleanup
 */
import { PrismaClient } from '@prisma/client';
import { createReservationService } from '../../apps/api/src/services/reservation.service.js';
import { createEventService } from '../../apps/api/src/services/event.service.js';
import { createEventRepository } from '../../apps/api/src/repositories/event.repository.js';
import { createOrderService } from '../../apps/api/src/services/order.service.js';

type Outcome = { label: string; ms: number };

const args = process.argv.slice(2);
const mode = args[0] ?? 'reserve';
const flag = (name: string, fallback: number) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? Number(args[i + 1]) : fallback;
};

const baseUrl = process.env.DATABASE_URL;
if (!baseUrl) throw new Error('Set DATABASE_URL');
const pool = flag('pool', 9);
const url = `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}connection_limit=${pool}&pool_timeout=${flag('pool-timeout', 10)}`;
const prisma = new PrismaClient({ datasources: { db: { url } } });

function classify(error: unknown): string {
  const e = error as { name?: string; statusCode?: number; code?: string; message?: string };
  if (e?.name === 'AppError') return `AppError ${e.statusCode}${e.code ? ` ${e.code}` : ''}`;
  if (e?.code) return `Prisma ${e.code}`;
  return `other: ${(e?.message ?? String(error)).slice(0, 60)}`;
}

function pct(values: number[], p: number) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]);
}

function summarize(title: string, outcomes: Outcome[]) {
  const byLabel = new Map<string, number>();
  for (const o of outcomes) byLabel.set(o.label, (byLabel.get(o.label) ?? 0) + 1);
  const ms = outcomes.map((o) => o.ms);
  console.log(`\n${title}: n=${outcomes.length}  p50=${pct(ms, 50)}ms  p95=${pct(ms, 95)}ms  max=${pct(ms, 100)}ms`);
  for (const [label, count] of [...byLabel.entries()].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(count).padStart(5)}  ${label}`);
  }
}

async function timed(fn: () => Promise<unknown>, okLabel = 'ok'): Promise<Outcome> {
  const start = performance.now();
  try {
    await fn();
    return { label: okLabel, ms: performance.now() - start };
  } catch (error) {
    return { label: classify(error), ms: performance.now() - start };
  }
}

async function setup(buyers: number, capacity: number, maxPerOrder = 4) {
  const run = `sim-${Date.now().toString(36)}`;
  const organizer = await prisma.user.create({
    data: { email: `${run}-org@example.com`, passwordHash: 'x', firstName: 'Sim', lastName: 'Org', role: 'ORGANIZER' },
  });
  const now = Date.now();
  const event = await prisma.event.create({
    data: {
      title: `Drop ${run}`,
      slug: run,
      description: 'drop-sim',
      category: 'CONCERT',
      status: 'PUBLISHED',
      startsAt: new Date(now + 30 * 86400_000),
      endsAt: new Date(now + 30 * 86400_000 + 3 * 3600_000),
      timezone: 'UTC',
      venueName: 'Sim Arena',
      venueAddress: '1 Sim St',
      venueCity: 'Sim',
      venueCapacity: capacity,
      organizerId: organizer.id,
      ticketTiers: {
        create: [
          {
            name: 'GA',
            price: 50,
            totalCapacity: capacity,
            maxPerOrder,
            salesStartAt: new Date(now - 60_000),
            salesEndAt: new Date(now + 20 * 86400_000),
          },
        ],
      },
    },
    include: { ticketTiers: true },
  });
  await prisma.user.createMany({
    data: Array.from({ length: buyers }, (_, i) => ({
      email: `${run}-b${i}@example.com`,
      passwordHash: 'x',
      firstName: 'Buyer',
      lastName: String(i),
    })),
  });
  const users = await prisma.user.findMany({ where: { email: { startsWith: `${run}-b` } }, select: { id: true } });
  return { run, event, tier: event.ticketTiers[0], users };
}

async function invariants(tierId: string) {
  const tier = await prisma.ticketTier.findUniqueOrThrow({ where: { id: tierId } });
  const pending = await prisma.orderItem.aggregate({
    where: { ticketTierId: tierId, order: { status: 'PENDING' } },
    _sum: { quantity: true },
  });
  const held = pending._sum.quantity ?? 0;
  console.log(
    `\nTier: capacity=${tier.totalCapacity} reserved=${tier.reservedCount} sold=${tier.soldCount} version=${tier.version}` +
      ` | sum(pending order qty)=${held} | unsold stock left=${tier.totalCapacity - tier.reservedCount - tier.soldCount}` +
      (held === tier.reservedCount ? '  [counter matches orders]' : '  [COUNTER DRIFT]'),
  );
}

async function reserve() {
  const buyers = flag('buyers', 200);
  const capacity = flag('capacity', 150);
  const pollers = flag('pollers', 0);
  const { event, tier, users } = await setup(buyers, capacity);
  const reservation = createReservationService(prisma);
  const events = createEventService(createEventRepository(prisma), prisma);
  await prisma.$queryRaw`SELECT 1`;

  let stop = false;
  const pollOutcomes: Outcome[] = [];
  const pollLoops = Array.from({ length: pollers }, async () => {
    while (!stop) pollOutcomes.push(await timed(() => events.getAvailability(event.id)));
  });

  const started = performance.now();
  const outcomes = await Promise.all(
    users.map((u) =>
      timed(() => reservation.reserveTickets({ userId: u.id, eventId: event.id, items: [{ tierId: tier.id, quantity: 1 }] })),
    ),
  );
  const wall = performance.now() - started;
  stop = true;
  await Promise.all(pollLoops);

  console.log(`reserve: ${buyers} buyers x 1 ticket, capacity ${capacity}, pool ${pool}, pollers ${pollers}; wall ${Math.round(wall)}ms`);
  summarize('POST /orders/reserve (service call)', outcomes);
  if (pollers > 0) summarize('GET /events/:id/availability (service call)', pollOutcomes);
  await invariants(tier.id);
}

async function browse() {
  const pollers = flag('pollers', 60);
  const seconds = flag('seconds', 10);
  const { event } = await setup(0, 1000);
  const events = createEventService(createEventRepository(prisma), prisma);
  await prisma.$queryRaw`SELECT 1`;
  const deadline = performance.now() + seconds * 1000;
  const outcomes: Outcome[] = [];
  await Promise.all(
    Array.from({ length: pollers }, async () => {
      while (performance.now() < deadline) outcomes.push(await timed(() => events.getAvailability(event.id)));
    }),
  );
  console.log(`browse: ${pollers} concurrent pollers for ${seconds}s, pool ${pool}; throughput ${Math.round(outcomes.length / seconds)} req/s`);
  summarize('GET /events/:id/availability (service call)', outcomes);
}

async function checkout() {
  const buyers = flag('buyers', 20);
  const readers = flag('readers', 40);
  const stripeMs = flag('stripe-ms', 1500);
  const { event, tier, users } = await setup(buyers, buyers * 2);
  const reservation = createReservationService(prisma);
  const orders = [];
  for (const u of users) {
    orders.push(await reservation.reserveTickets({ userId: u.id, eventId: event.id, items: [{ tierId: tier.id, quantity: 1 }] }));
  }

  let intents = 0;
  const slowStripe = {
    paymentIntents: {
      async create() {
        await new Promise((r) => setTimeout(r, stripeMs));
        intents += 1;
        return { id: `pi_sim_${Math.random().toString(36).slice(2)}`, client_secret: 'cs_sim' };
      },
      async retrieve(id: string) {
        await new Promise((r) => setTimeout(r, stripeMs / 3));
        return { id, client_secret: 'cs_sim' };
      },
    },
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const orderService = createOrderService(prisma, slowStripe as any);
  await prisma.$queryRaw`SELECT 1`;

  let stop = false;
  const readerOutcomes: Outcome[] = [];
  const checkoutsDone = Promise.all(orders.map((o) => timed(() => orderService.checkout(o.id, o.userId))));
  // Unrelated traffic sharing the same pool: the public event list.
  const readerLoops = Array.from({ length: readers }, async () => {
    while (!stop) {
      readerOutcomes.push(
        await timed(() => prisma.event.findMany({ where: { status: 'PUBLISHED' }, take: 20, include: { ticketTiers: true } })),
      );
    }
  });
  const outcomes = await checkoutsDone;
  stop = true;
  await Promise.all(readerLoops);

  console.log(`checkout: ${buyers} concurrent checkouts, fake Stripe latency ${stripeMs}ms, ${readers} concurrent readers, pool ${pool}`);
  summarize('POST /orders/:id/checkout (service call)', outcomes);
  summarize('GET /events (unrelated reads, same pool)', readerOutcomes);
  console.log(`PaymentIntents created: ${intents}`);
}

async function cleanup() {
  const sim = { startsWith: 'sim-' };
  await prisma.ticket.deleteMany({ where: { event: { slug: sim } } });
  await prisma.orderItem.deleteMany({ where: { order: { event: { slug: sim } } } });
  await prisma.order.deleteMany({ where: { event: { slug: sim } } });
  await prisma.ticketTier.deleteMany({ where: { event: { slug: sim } } });
  await prisma.event.deleteMany({ where: { slug: sim } });
  const users = await prisma.user.deleteMany({ where: { email: sim } });
  console.log(`cleaned up ${users.count} sim users and their events`);
}

const modes: Record<string, () => Promise<void>> = { reserve, browse, checkout, cleanup };
if (!modes[mode]) throw new Error(`unknown mode ${mode}; use reserve | browse | checkout | cleanup`);
await modes[mode]().finally(() => prisma.$disconnect());
