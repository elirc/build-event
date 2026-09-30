# Keep simulated and external guarantees separate

The accepted API tests and type checks are recorded below with their exact command arguments and terminal results. Installation or Prisma client generation is setup evidence, not a passing behavioral suite. Failed attempts remain in the campaign history and are not silently converted into successes.

The first API attempt could not resolve the ticket-renderer package before its compiled output existed. Building both local packages resolved that setup failure. A later lint run found unused parameters in the new provider fake; the final fixture uses them to assert the exact amount, currency, metadata, and stable idempotency key. The full API suite then passed eleven cases. Workspace lint retains three existing web image-usage warnings, so this is not a claim of a warning-free application.

The added regression file simulates Prisma, Stripe intent calls, and QR verification. It checks stable provider keys, conditional binding predicates, amount guards, one-winner completion, the free-checkout cancellation response, event binding, and competing scan metadata. Its stateful fakes are deliberately stronger than unconditional mock returns but still do not implement real database rollback or provider idempotency storage.

No payment is charged and no live Stripe webhook is exercised. No cryptographic claim follows from the mocked QR decoder. The route's existing event-access middleware remains responsible for staff authorization; the service additionally binds the ticket and payload to that event.

QR generation occurs after the completion transaction. A failure there does not roll back committed inventory and tickets, and this change does not add a recovery worker for that separate boundary. Provider effects can likewise outlive a failed local binding. These limits are part of the result, alongside original snapshots and source-linked exercises. They identify where additional integration or operational work would need its own concrete contract and evidence.

## Source excerpt

From [apps/api/tests/order-checkin.test.ts](../apps/api/tests/order-checkin.test.ts).

```ts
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
    expect(repeat).toMatchObject({
      error: 'Already checked in',
      alreadyCheckedIn: { by: 'Staff One' },
    });
    expect(predicates).toEqual([
      { id: 'ticket-1', eventId: 'event-1', status: 'VALID' },
      { id: 'ticket-1', eventId: 'event-1', status: 'VALID' },
    ]);
  });

  it('rejects a QR bound to another event without mutating the ticket', async () => {
    qrPayload = { tid: 'ticket-1', eid: 'event-2', code: 'code-1' };
    const updateMany = vi.fn();
    const prisma = {
      ticket: { findUnique: vi.fn(), updateMany },
    } as unknown as PrismaClient;

    const result = await createCheckinService(prisma).checkIn(
      'signed-token',
      'event-1',
      'staff-1',
    );

    expect(result).toEqual({ success: false, error: 'Ticket is not valid for this event' });
    expect(updateMany).not.toHaveBeenCalled();
  });
});
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)

## Recorded command evidence

The accepted test evidence covers **11 distinct passing tests**. The commands below define the verified scope; repeated targeted runs do not increase the count.

| Check | Recorded command | Exit | Evidence |
|---|---|---:|---|
| `astra-buildevent-api-tests-r3` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "test", "-w", "@ticketing/api", "--", "--maxWorkers=1", "--minWorkers=1", "--testTimeout=60000", "--hookTimeout=60000"]` | 0 | [record](evidence/astra-buildevent-api-tests-r3.json), [log](evidence/astra-buildevent-api-tests-r3.log) |
| `astra-buildevent-typecheck-r2` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "typecheck", "--", "--concurrency=1"]` | 0 | [record](evidence/astra-buildevent-typecheck-r2.json), [log](evidence/astra-buildevent-typecheck-r2.log) |
| `astra-buildevent-lint-r2` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "lint", "--", "--concurrency=1"]` | 0 | [record](evidence/astra-buildevent-lint-r2.json), [log](evidence/astra-buildevent-lint-r2.log) |
| `astra-buildevent-package-build-r1` | `["node", "C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js", "run", "build", "-w", "@ticketing/shared", "-w", "@ticketing/ticket-renderer"]` | 0 | [record](evidence/astra-buildevent-package-build-r1.json), [log](evidence/astra-buildevent-package-build-r1.log) |
