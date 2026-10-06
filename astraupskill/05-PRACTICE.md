# Predict each competing request

Exercise one: start two paid checkouts for the same pending order. Both call the provider before either stores the intent. Predict the idempotency keys, local update counts, and returned secret when the provider returns the same intent for both. Explain why two provider calls are compatible with this test's contract.

Exercise two: change the order amount or cancel it after the provider call but before the local binding. Identify which predicate prevents the stale association and what the service should report. Describe the remote uncertainty that remains outside the local database operation.

Exercise three: race two completeOrder calls for an order containing two tickets. Predict the boolean results, number of inventory updates, and issued ticket count. Then make a free order become cancelled during completion and predict the checkout response.

Exercise four: scan one valid ticket concurrently with two staff identities. State how many successes are allowed and where the losing request gets its timestamp and staff name. Explain why returning the losing scanner's own identity would be misleading.

Exercise five: present a correctly decoded QR whose event differs from the authorized route event. Identify the rejection point and which database mutation must remain unused. Distinguish event binding from the separate signature-verification responsibility.

## Checking your answers

Predict on paper first, then compare against the labelled answers in
[06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md). The authoritative
check is `apps/api/tests/order-checkin.test.ts`, quoted below — its
assertions encode the expected winner/loser results, update counts, and
conflict responses. After `npm install`, `npm test` runs it through
Turborepo (`turbo test` fans out to every workspace).

## Source excerpt

From [apps/api/tests/order-checkin.test.ts](../apps/api/tests/order-checkin.test.ts).

```ts
  it('lets one concurrent completion update inventory and issue tickets', async () => {
    const state = { status: 'PENDING', tierUpdates: 0, tickets: [] as Array<Record<string, unknown>> };
    const completionPredicates: unknown[] = [];
    const fullOrder = {
      id: 'order-free',
      userId: 'user-1',
      eventId: 'event-1',
      status: 'PENDING',
      user: { firstName: 'Ada', lastName: 'Learner', email: 'ada@example.com' },
      items: [{ ticketTierId: 'tier-1', quantity: 2 }],
    };
    const tx = {
      order: {
        findUnique: vi.fn(async () => ({ ...fullOrder, status: state.status })),
        updateMany: vi.fn(async (args: { where: unknown }) => {
          completionPredicates.push(args.where);
          if (state.status !== 'PENDING') return { count: 0 };
          state.status = 'COMPLETED';
          return { count: 1 };
        }),
      },
      ticketTier: {
        update: vi.fn(async () => {
          state.tierUpdates += 1;
        }),
      },
      ticket: {
        create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
          state.tickets.push({ id: `ticket-${state.tickets.length + 1}`, ...data });
        }),
      },
    };
    const update = vi.fn(async () => ({}));
    const prisma = {
      $transaction: vi.fn(async (work: (client: typeof tx) => Promise<boolean>) => work(tx)),
      ticket: {
        findMany: vi.fn(async () => state.tickets),
        update,
      },
    } as unknown as PrismaClient;
    const stripe = { paymentIntents: { create: vi.fn(), retrieve: vi.fn() } } as unknown as Stripe;
    const service = createOrderService(prisma, stripe);

    const results = await Promise.all([
      service.completeOrder(fullOrder as never),
      service.completeOrder(fullOrder as never),
    ]);

    expect(results.sort()).toEqual([false, true]);
    expect(state.tierUpdates).toBe(1);
    expect(state.tickets).toHaveLength(2);
    expect(update).toHaveBeenCalledTimes(2);
    expect(completionPredicates).toEqual([
      { id: 'order-free', status: 'PENDING' },
      { id: 'order-free', status: 'PENDING' },
    ]);
  });
});

describe('event-scoped atomic check-in', () => {
  beforeEach(() => {
    qrPayload = { tid: 'ticket-1', eid: 'event-1', code: 'code-1' };
  });

  it('has one winner and reports stored metadata to the competing repeat', async () => {
    const ticket = {
      id: 'ticket-1',
      eventId: 'event-1',
      ticketCode: 'code-1',
      status: 'VALID',
      checkedInAt: null as Date | null,
      checkedInById: null as string | null,
      checkedInBy: null as { firstName: string; lastName: string } | null,
      attendeeName: 'Ada Learner',
      tier: { name: 'General' },
      seat: { label: 'A-1' },
      event: {},
    };
    const predicates: unknown[] = [];
    const prisma = {
      ticket: {
        findUnique: vi.fn(async () => ({ ...ticket })),
        updateMany: vi.fn(async (args: {
          where: unknown;
          data: { checkedInAt: Date; checkedInById: string };
        }) => {
          predicates.push(args.where);
          if (ticket.status !== 'VALID') return { count: 0 };
          ticket.status = 'CHECKED_IN';
          ticket.checkedInAt = args.data.checkedInAt;
          ticket.checkedInById = args.data.checkedInById;
          ticket.checkedInBy = { firstName: 'Staff', lastName: 'One' };
          return { count: 1 };
        }),
      },
    } as unknown as PrismaClient;
    const service = createCheckinService(prisma);

    const results = await Promise.all([
      service.checkIn('signed-token', 'event-1', 'staff-1'),
      service.checkIn('signed-token', 'event-1', 'staff-2'),
    ]);

    expect(results.filter((result) => result.success)).toHaveLength(1);
    const repeat = results.find((result) => !result.success);
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
