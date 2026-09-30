import type { PrismaClient } from '@prisma/client';
import type Stripe from 'stripe';
import { beforeEach, describe, expect, it, vi } from 'vitest';

let qrPayload: { tid: string; eid: string; code: string } | null = null;
vi.mock('@ticketing/ticket-renderer', () => ({
  verifyTicketQR: () => qrPayload,
  generateTicketQR: async () => 'data:image/png;base64,fixture',
}));

import { createCheckinService } from '../src/services/checkin.service.js';
import { createOrderService } from '../src/services/order.service.js';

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
        })),
      },
    } as unknown as PrismaClient;
    const create = vi.fn();
    const stripe = { paymentIntents: { create, retrieve: vi.fn() } } as unknown as Stripe;

    await expect(createOrderService(prisma, stripe).checkout('order-1', 'user-1')).rejects.toMatchObject({
      statusCode: 409,
      code: 'INVALID_ORDER_AMOUNT',
    });
    expect(create).not.toHaveBeenCalled();
    expect(stripe.paymentIntents.retrieve).not.toHaveBeenCalled();
  });

  it('does not report a cancelled free checkout as completed after losing the state race', async () => {
    const pending = {
      id: 'free-order', userId: 'user-1', status: 'PENDING', totalAmount: 0,
      expiresAt: null, stripePaymentIntentId: null,
    };
    const cancelled = { ...pending, status: 'CANCELLED' };
    const tx = { order: { findUnique: vi.fn(async () => cancelled) } };
    const prisma = {
      order: { findUnique: vi.fn().mockResolvedValueOnce(pending).mockResolvedValue(cancelled) },
      $transaction: vi.fn(async (work: (client: typeof tx) => Promise<boolean>) => work(tx)),
    } as unknown as PrismaClient;
    const create = vi.fn();
    const stripe = { paymentIntents: { create, retrieve: vi.fn() } } as unknown as Stripe;

    await expect(createOrderService(prisma, stripe).checkout('free-order', 'user-1'))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(create).not.toHaveBeenCalled();
  });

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
