import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
import { addDays, addHours, addMinutes, subDays } from 'date-fns';

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.ticket.deleteMany(),
    prisma.orderItem.deleteMany(),
    prisma.order.deleteMany(),
    prisma.waitlist.deleteMany(),
    prisma.promoCode.deleteMany(),
    prisma.seat.deleteMany(),
    prisma.row.deleteMany(),
    prisma.section.deleteMany(),
    prisma.seatingChart.deleteMany(),
    prisma.ticketTier.deleteMany(),
    prisma.eventScheduleItem.deleteMany(),
    prisma.event.deleteMany(),
    prisma.organizerTeamMember.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await hash('Password123!', 12);

  const organizer = await prisma.user.create({
    data: {
      email: 'organizer@example.com',
      passwordHash,
      firstName: 'Sarah',
      lastName: 'Chen',
      role: 'ORGANIZER',
      emailVerified: true,
      organizationName: 'TechConf Events',
      organizationUrl: 'https://techconf.example.com',
    },
  });

  await prisma.user.create({
    data: {
      email: 'attendee@example.com',
      passwordHash,
      firstName: 'Alex',
      lastName: 'Rivera',
      role: 'ATTENDEE',
      emailVerified: true,
    },
  });

  const staff = await prisma.user.create({
    data: {
      email: 'staff@example.com',
      passwordHash,
      firstName: 'Jamie',
      lastName: 'Park',
      role: 'ATTENDEE',
      emailVerified: true,
    },
  });

  await prisma.organizerTeamMember.create({
    data: {
      userId: staff.id,
      organizerId: organizer.id,
      canScan: true,
      canEdit: false,
      acceptedAt: new Date(),
    },
  });

  const now = new Date();

  const conference = await prisma.event.create({
    data: {
      title: 'TechConf 2026',
      slug: 'techconf-2026',
      description:
        'The premier technology conference of the year. Three days of talks, workshops, and networking.',
      category: 'CONFERENCE',
      status: 'PUBLISHED',
      startsAt: addDays(now, 30),
      endsAt: addDays(now, 32),
      timezone: 'America/Chicago',
      venueName: 'Madison Convention Center',
      venueAddress: '200 E Washington Ave, Madison, WI 53703',
      venueCity: 'Madison',
      venueState: 'WI',
      venueCountry: 'US',
      venueCapacity: 2000,
      organizerId: organizer.id,
      publishedAt: subDays(now, 5),
      ticketTiers: {
        create: [
          {
            name: 'Early Bird',
            description: 'Limited early bird pricing',
            price: 149,
            totalCapacity: 200,
            maxPerOrder: 4,
            salesStartAt: subDays(now, 10),
            salesEndAt: addDays(now, 7),
            sortOrder: 0,
          },
          {
            name: 'General Admission',
            description: 'Full conference access',
            price: 249,
            totalCapacity: 1500,
            maxPerOrder: 6,
            salesStartAt: addDays(now, 7),
            salesEndAt: addDays(now, 29),
            sortOrder: 1,
          },
          {
            name: 'VIP',
            description: 'Speaker dinner and premium seating',
            price: 599,
            totalCapacity: 100,
            maxPerOrder: 2,
            salesStartAt: subDays(now, 10),
            salesEndAt: addDays(now, 25),
            sortOrder: 2,
          },
        ],
      },
      scheduleItems: {
        create: [
          {
            title: 'Keynote: The Future of AI',
            speaker: 'Dr. Emily Zhang',
            room: 'Main Stage',
            startsAt: addHours(addDays(now, 30), 9),
            endsAt: addHours(addDays(now, 30), 10),
            sortOrder: 0,
          },
          {
            title: 'Workshop: Building Scalable APIs',
            speaker: 'Marcus Johnson',
            room: 'Workshop Room A',
            startsAt: addMinutes(addHours(addDays(now, 30), 10), 30),
            endsAt: addHours(addDays(now, 30), 12),
            sortOrder: 1,
          },
        ],
      },
    },
  });

  const concert = await prisma.event.create({
    data: {
      title: 'Jazz Night at The Grand',
      slug: 'jazz-night-grand',
      description: 'An intimate evening of jazz featuring local artists.',
      category: 'CONCERT',
      status: 'PUBLISHED',
      startsAt: addDays(now, 14),
      endsAt: addHours(addDays(now, 14), 3),
      timezone: 'America/Chicago',
      venueName: 'The Grand Theater',
      venueAddress: '123 State St, Madison, WI 53703',
      venueCity: 'Madison',
      venueState: 'WI',
      venueCountry: 'US',
      venueCapacity: 150,
      organizerId: organizer.id,
      publishedAt: subDays(now, 3),
      ticketTiers: {
        create: [
          {
            name: 'Standard',
            price: 35,
            totalCapacity: 100,
            maxPerOrder: 4,
            salesStartAt: subDays(now, 3),
            salesEndAt: addDays(now, 13),
            sortOrder: 0,
          },
          {
            name: 'Premium',
            description: 'Front rows with a complimentary drink',
            price: 65,
            totalCapacity: 50,
            maxPerOrder: 2,
            salesStartAt: subDays(now, 3),
            salesEndAt: addDays(now, 13),
            sortOrder: 1,
          },
        ],
      },
    },
  });

  await prisma.promoCode.create({
    data: {
      eventId: conference.id,
      code: 'EARLYBIRD20',
      discountType: 'PERCENTAGE',
      discountValue: 20,
      maxUses: 100,
      validFrom: subDays(now, 10),
      validUntil: addDays(now, 5),
    },
  });

  await prisma.seatingChart.create({
    data: {
      eventId: concert.id,
      name: 'Grand Theater Main',
      sections: {
        create: [
          {
            name: 'Orchestra',
            color: '#2563eb',
            offsetX: 110,
            offsetY: 100,
            rows: {
              create: Array.from({ length: 5 }).map((_, rowIndex) => ({
                label: String.fromCharCode(65 + rowIndex),
                sortOrder: rowIndex,
                startX: 60,
                startY: rowIndex * 42,
                seats: {
                  create: Array.from({ length: 12 }).map((__, seatIndex) => ({
                    seatNumber: String(seatIndex + 1),
                    label: `Orchestra ${String.fromCharCode(65 + rowIndex)}-${seatIndex + 1}`,
                    category: rowIndex < 2 ? 'Premium' : 'Standard',
                    posX: seatIndex * 34,
                    posY: 0,
                  })),
                },
              })),
            },
          },
        ],
      },
    },
  });

  console.log('Seed complete');
  console.log('  Organizer: organizer@example.com / Password123!');
  console.log('  Attendee:  attendee@example.com / Password123!');
  console.log('  Staff:     staff@example.com / Password123!');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
