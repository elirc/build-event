import type { PrismaClient } from '@prisma/client';
import type { CreateEventInput } from '@ticketing/shared';
import type { EventRepository } from '../repositories/event.repository.js';
import { AppError } from '../utils/errors.js';

export function createEventService(eventRepo: EventRepository, prisma: PrismaClient) {
  return {
    findBySlug: eventRepo.findBySlug,

    findPublished(input: {
      category?: string;
      search?: string;
      startDate?: string;
      endDate?: string;
      cursor?: string;
      limit?: number;
    }) {
      return eventRepo.findPublished({
        ...input,
        startDate: input.startDate ? new Date(input.startDate) : undefined,
        endDate: input.endDate ? new Date(input.endDate) : undefined,
      });
    },

    async create(input: CreateEventInput, organizerId: string) {
      const totalTierCapacity = input.tiers.reduce((sum, tier) => sum + tier.totalCapacity, 0);
      if (totalTierCapacity > input.venueCapacity) {
        throw new AppError(
          `Total ticket capacity (${totalTierCapacity}) exceeds venue capacity (${input.venueCapacity})`,
          400,
        );
      }

      for (const tier of input.tiers) {
        if (new Date(tier.salesEndAt) > new Date(input.startsAt)) {
          throw new AppError(`Tier "${tier.name}" sales end after event starts`, 400);
        }
      }

      return eventRepo.create({ ...input, organizerId });
    },

    async publish(eventId: string, userId: string) {
      const event = await eventRepo.findById(eventId);
      if (!event) throw new AppError('Event not found', 404);
      if (event.organizerId !== userId) throw new AppError('Not your event', 403);
      if (event.status !== 'DRAFT') throw new AppError('Only draft events can be published', 400);
      if (event.ticketTiers.length === 0) {
        throw new AppError('Add at least one ticket tier before publishing', 400);
      }
      if (event.startsAt <= new Date()) throw new AppError('Event start date must be in the future', 400);
      return eventRepo.update(eventId, { status: 'PUBLISHED', publishedAt: new Date() });
    },

    async cancel(eventId: string, userId: string) {
      const event = await eventRepo.findById(eventId);
      if (!event) throw new AppError('Event not found', 404);
      if (event.organizerId !== userId) throw new AppError('Not your event', 403);
      return eventRepo.update(eventId, { status: 'CANCELLED' });
    },

    async getAvailability(eventId: string) {
      const tiers = await prisma.ticketTier.findMany({
        where: { eventId, isActive: true },
        orderBy: { sortOrder: 'asc' },
      });
      const now = new Date();

      return tiers.map((tier) => {
        const available = tier.totalCapacity - tier.soldCount - tier.reservedCount;
        const salesStarted = tier.salesStartAt <= now;
        const salesEnded = tier.salesEndAt <= now;
        const statusLabel = !salesStarted
          ? `On sale ${tier.salesStartAt.toISOString()}`
          : salesEnded
            ? 'Sales ended'
            : available === 0
              ? 'Sold out'
              : available <= tier.totalCapacity * 0.1
                ? `Only ${available} left`
                : 'Available';

        return {
          id: tier.id,
          name: tier.name,
          description: tier.description,
          price: Number(tier.price),
          available,
          maxPerOrder: Math.min(tier.maxPerOrder, Math.max(available, 0)),
          isPurchasable: salesStarted && !salesEnded && available > 0,
          statusLabel,
          salesStartAt: tier.salesStartAt,
          salesEndAt: tier.salesEndAt,
        };
      });
    },
  };
}
