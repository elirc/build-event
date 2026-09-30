# Use stateful fakes and state their limits

The checkout fake lets two callers read the same pending snapshot. It records both provider keys and simulates a one-winner intent binding. The assertions check the key and every important update predicate, then verify both callers return the same fixture client secret. This is provider-contract simulation, not a live payment run.

Invalid amount cases include nonfinite, negative, unsafe-cent, and invalid-existing-intent inputs. Both create and retrieve must remain unused. The free-checkout cancellation case changes the transaction's order view to CANCELLED and requires a conflict instead of a completed response.

The completion fake records inventory updates and ticket rows while its conditional claim chooses one winner. The scan fake similarly retains checked-in time and staff identity so the losing request must report stored metadata. A foreign-event QR is rejected before any ticket mutation.

These fakes do not implement a database's locking or rollback engine. They prove that the service issues the intended conditional operations and handles their outcomes. Separate database integration would be needed to certify isolation and transactional rollback. QR verification is mocked in this file, so the event-binding assertion must not be described as a cryptographic test. Preserve these boundaries when summarizing a successful run.

## Source excerpt

From [apps/api/tests/order-checkin.test.ts](../apps/api/tests/order-checkin.test.ts).

```ts
describe('checkout retry safety (simulated provider)', () => {
  it('uses one stable provider key and conditionally persists the same intent', async () => {
    const updatedAt = new Date('2026-09-19T10:00:00.000Z');
    const order = {
      id: 'order-1',
      orderNumber: 'EVT-1',
      userId: 'user-1',
      eventId: 'event-1',
      status: 'PENDING',
      totalAmount: 25,
      expiresAt: new Date('2099-01-01T00:00:00.000Z'),
      stripePaymentIntentId: null as string | null,
      updatedAt,
      items: [],
      event: {},
    };
    const updatePredicates: unknown[] = [];
    const prisma = {
      order: {
        findUnique: vi.fn(async () => ({ ...order })),
        updateMany: vi.fn(async (args: { where: unknown; data: { stripePaymentIntentId: string } }) => {
          updatePredicates.push(args.where);
          if (order.stripePaymentIntentId !== null) return { count: 0 };
          order.stripePaymentIntentId = args.data.stripePaymentIntentId;
          return { count: 1 };
        }),
      },
    } as unknown as PrismaClient;
    const create = vi.fn(async (
      params: Stripe.PaymentIntentCreateParams,
      options?: Stripe.RequestOptions,
    ) => {
      expect(params).toEqual({
        amount: 2500,
        currency: 'usd',
        metadata: { orderId: 'order-1', eventId: 'event-1', orderNumber: 'EVT-1' },
      });
      expect(options).toEqual({ idempotencyKey: 'order:order-1:payment-intent' });
      return { id: 'pi-order-1', client_secret: 'secret-1' };
    });
    const stripe = {
      paymentIntents: { create, retrieve: vi.fn() },
    } as unknown as Stripe;
    const service = createOrderService(prisma, stripe);

    const [first, second] = await Promise.all([
      service.checkout(order.id, order.userId),
      service.checkout(order.id, order.userId),
    ]);

    expect(first).toEqual({ clientSecret: 'secret-1' });
    expect(second).toEqual({ clientSecret: 'secret-1' });
    expect(create).toHaveBeenCalledTimes(2);
    const keys = create.mock.calls.map((call) => call[1]?.idempotencyKey);
    expect(new Set(keys)).toEqual(new Set(['order:order-1:payment-intent']));
    expect(updatePredicates).toHaveLength(2);
    expect(updatePredicates[0]).toMatchObject({
      id: 'order-1',
      userId: 'user-1',
      status: 'PENDING',
      totalAmount: 25,
      updatedAt,
      stripePaymentIntentId: null,
    });
    expect(order.stripePaymentIntentId).toBe('pi-order-1');
  });

  it('checks ownership and order state before calling the provider', async () => {
    const prisma = {
      order: {
        findUnique: vi.fn(async () => ({
          id: 'order-1',
          userId: 'user-1',
          status: 'COMPLETED',
          totalAmount: 25,
          expiresAt: null,
          stripePaymentIntentId: null,
          items: [],
          event: {},
        })),
      },
    } as unknown as PrismaClient;
    const create = vi.fn();
    const stripe = { paymentIntents: { create, retrieve: vi.fn() } } as unknown as Stripe;

    await expect(createOrderService(prisma, stripe).checkout('order-1', 'user-1')).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([
    ['non-finite', Number.NaN, null],
    ['negative', -1, null],
    ['unsafe integer cents', Number.MAX_SAFE_INTEGER, null],
    ['invalid existing intent', -1, 'pi-existing'],
  ])('rejects a %s payment amount before calling the provider', async (_label, totalAmount, stripePaymentIntentId) => {
    const prisma = {
      order: {
        findUnique: vi.fn(async () => ({
          id: 'order-1',
          userId: 'user-1',
          eventId: 'event-1',
          orderNumber: 'EVT-1',
          status: 'PENDING',
          totalAmount,
          expiresAt: null,
          stripePaymentIntentId,
          items: [],
          event: {},
```

## Course navigation

[README](README.md) / [01-CODEBASE-MAP](01-CODEBASE-MAP.md) / [02-CONCEPTS](02-CONCEPTS.md) / [03-WORKED-CHANGE](03-WORKED-CHANGE.md) / [04-TESTING-AND-DEBUGGING](04-TESTING-AND-DEBUGGING.md) / [05-PRACTICE](05-PRACTICE.md) / [06-SOLUTIONS-AND-REVIEW](06-SOLUTIONS-AND-REVIEW.md) / [07-TRACE-LAB](07-TRACE-LAB.md) / [VERIFICATION](VERIFICATION.md)
