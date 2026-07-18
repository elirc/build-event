import type { EventCategory, Prisma, PrismaClient } from '@prisma/client';
import type { CreateEventInput } from '@ticketing/shared';

const categoryMap: Record<string, EventCategory> = {
  conference: 'CONFERENCE',
  concert: 'CONCERT',
  workshop: 'WORKSHOP',
  meetup: 'MEETUP',
  sports: 'SPORTS',
  theater: 'THEATER',
  festival: 'FESTIVAL',
  other: 'OTHER',
};

export function createEventRepository(prisma: PrismaClient) {
  return {
    findById(id: string) {
      return prisma.event.findUnique({
        where: { id },
        include: { ticketTiers: true },
      });
    },

    findBySlug(slug: string) {
      return prisma.event.findUnique({
        where: { slug },
        include: {
          ticketTiers: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
          organizer: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              organizationName: true,
              organizationLogo: true,
              avatarUrl: true,
            },
          },
          scheduleItems: { orderBy: { startsAt: 'asc' } },
          _count: { select: { orders: { where: { status: 'COMPLETED' } } } },
        },
      });
    },

    async findPublished(params: {
      category?: string;
      search?: string;
      startDate?: Date;
      endDate?: Date;
      cursor?: string;
      limit?: number;
    }) {
      const limit = params.limit ?? 20;
      const startsAt: Prisma.DateTimeFilter = { gte: params.startDate ?? new Date() };
      if (params.endDate) startsAt.lte = params.endDate;

      const where: Prisma.EventWhereInput = {
        status: 'PUBLISHED',
        startsAt,
        ...(params.category && { category: categoryMap[params.category] }),
        ...(params.search && {
          OR: [
            { title: { contains: params.search, mode: 'insensitive' } },
            { description: { contains: params.search, mode: 'insensitive' } },
            { venueName: { contains: params.search, mode: 'insensitive' } },
            { venueCity: { contains: params.search, mode: 'insensitive' } },
          ],
        }),
      };

      const events = await prisma.event.findMany({
        where,
        orderBy: { startsAt: 'asc' },
        take: limit + 1,
        ...(params.cursor && { cursor: { id: params.cursor }, skip: 1 }),
        include: {
          ticketTiers: { where: { isActive: true }, orderBy: { price: 'asc' }, take: 1 },
          organizer: { select: { organizationName: true, avatarUrl: true } },
        },
      });

      const hasMore = events.length > limit;
      const items = hasMore ? events.slice(0, limit) : events;
      return { items, nextCursor: hasMore ? items[items.length - 1]?.id : null, hasMore };
    },

    create(data: CreateEventInput & { organizerId: string }) {
      const slug = generateEventSlug(data.title);
      return prisma.event.create({
        data: {
          title: data.title,
          slug,
          description: data.description,
          category: categoryMap[data.category],
          startsAt: new Date(data.startsAt),
          endsAt: new Date(data.endsAt),
          timezone: data.timezone,
          venueName: data.venueName,
          venueAddress: data.venueAddress,
          venueCity: data.venueCity,
          venueState: data.venueState,
          venueCountry: data.venueCountry,
          venueCapacity: data.venueCapacity,
          isOnline: data.isOnline,
          onlineUrl: data.onlineUrl,
          coverImageUrl: data.coverImageUrl,
          organizerId: data.organizerId,
          ticketTiers: {
            create: data.tiers.map((tier, index) => ({
              name: tier.name,
              description: tier.description,
              price: tier.price,
              totalCapacity: tier.totalCapacity,
              maxPerOrder: tier.maxPerOrder,
              salesStartAt: new Date(tier.salesStartAt),
              salesEndAt: new Date(tier.salesEndAt),
              sortOrder: index,
            })),
          },
        },
        include: { ticketTiers: true },
      });
    },

    update(id: string, data: Prisma.EventUpdateInput) {
      return prisma.event.update({ where: { id }, data, include: { ticketTiers: true } });
    },
  };
}

function generateEventSlug(title: string) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export type EventRepository = ReturnType<typeof createEventRepository>;
