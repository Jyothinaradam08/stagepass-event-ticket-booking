import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

function daysFromNow(days: number, hour = 18): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
}

async function main(): Promise<void> {
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@eventhub.local').trim().toLowerCase();
  const adminName = process.env.ADMIN_NAME || 'System Admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'AdminPassword123!';

  const adminPasswordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const sampleEvents = [
    {
      eventCode: 'CON-2026-001',
      name: 'Midnight Symphony & Electronic Fusion',
      venue: 'Grand Symphony Hall, Bengaluru',
      category: 'Concert',
      description:
        'An unforgettable evening blending a 40-piece live orchestra with analog synthesizers and spatial lighting.',
      imageUrl:
        'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(14, 19),
      ticketPrice: 75.0,
      availableSeats: 180,
    },
    {
      eventCode: 'TECH-2026-002',
      name: 'CloudScale & Distributed Systems Summit',
      venue: 'Convention Center Hall A, Hyderabad',
      category: 'Conference',
      description:
        'Deep-dive engineering talks on resilient architectures, database internals, and AI-native developer tooling.',
      imageUrl:
        'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(21, 9),
      ticketPrice: 149.0,
      availableSeats: 250,
    },
    {
      eventCode: 'SPRT-2026-003',
      name: 'Premier City Derby Championship',
      venue: 'National Athletics Arena, Mumbai',
      category: 'Sports',
      description:
        'High-stakes floodlit evening derby with fan zones, live stats, and championship seating.',
      imageUrl:
        'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(10, 18),
      ticketPrice: 55.0,
      availableSeats: 420,
    },
    {
      eventCode: 'THTR-2026-004',
      name: 'The Glass Clockmaker: Modern Stage Drama',
      venue: 'Royal Heritage Playhouse, Pune',
      category: 'Theatre',
      description:
        'Award-winning contemporary play exploring memory, craftsmanship, and ambition across three acts.',
      imageUrl:
        'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(18, 19),
      ticketPrice: 45.0,
      availableSeats: 95,
    },
    {
      eventCode: 'WRK-2026-005',
      name: 'Hands-On TDD & Clean Architecture Workshop',
      venue: 'Founders Studio, Bengaluru',
      category: 'Workshop',
      description:
        'Full-day practical engineering workshop covering Red-Green-Refactor, domain modeling, and concurrency testing.',
      imageUrl:
        'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(7, 10),
      ticketPrice: 89.5,
      availableSeats: 40,
    },
    {
      eventCode: 'CON-2026-006',
      name: 'Acoustic Sunset Sessions',
      venue: 'Skyline Amphitheatre, Goa',
      category: 'Concert',
      description:
        'Intimate open-air acoustic sets by indie folk and soulful vocalists overlooking the coast.',
      imageUrl:
        'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
      dateTime: daysFromNow(30, 17),
      ticketPrice: 39.0,
      availableSeats: 15,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: event,
      create: event,
    });
  }

  console.log(`Seeded admin (${adminEmail}) and ${sampleEvents.length} upcoming events.`);
}

main()
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
