/**
 * Development seed data.
 *
 * Purpose: give the admin dashboard something realistic to be
 * built against - an empty leads table makes it impossible to see whether a
 * list, a filter or an empty state is right.
 *
 * Safety: refuses to run against production. Seeding is destructive by design
 * here (it clears the tables it owns first) so that repeated runs are
 * idempotent rather than accumulating duplicates, and that behaviour must never
 * touch real submissions.
 *
 * Run with: npx prisma db seed
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
// Import directly from generated client directory
// @ts-ignore
// Replace line 19 with:
import { PrismaClient, LeadEventType, LeadKind, LeadStatus, Role } from '../src/generated/prisma/client';

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error('DATABASE_URL is not set. Copy .env.example to .env and set it.');
  process.exit(1);
}

if (process.env.NODE_ENV === 'production') {
  console.error('Refusing to seed a production database.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const MONTHS_RETAINED = Number(process.env.LEAD_RETENTION_MONTHS ?? 24);

function daysAgo(days: number): Date {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date;
}

function retentionFrom(createdAt: Date): Date {
  const expires = new Date(createdAt);
  expires.setMonth(expires.getMonth() + MONTHS_RETAINED);
  return expires;
}

/**
 * Fictional submissions. Names and companies match the placeholder businesses
 * already used across the site so the seeded pipeline reads coherently.
 */
const enquiries = [
  {
    kind: LeadKind.PROJECT_ENQUIRY,
    status: LeadStatus.NEW,
    name: 'Elena Barros',
    email: 'elena@northwinddental.example',
    company: 'Northwind Dental',
    website: 'https://northwinddental.example',
    budget: '$2,500 - $5,000',
    message:
      'We run five practices and our booking flow loses most people on mobile. Looking for a rebuild before the new year.',
    payload: { services: ['New website', 'Booking system', 'SEO'] },
    createdAt: daysAgo(1),
  },
  {
    kind: LeadKind.PROJECT_ENQUIRY,
    status: LeadStatus.QUALIFIED,
    name: 'Priya Raman',
    email: 'priya@auburnandsage.example',
    company: 'Auburn & Sage',
    website: 'https://auburnandsage.example',
    budget: '$5,000 - $10,000',
    message: 'Our product pages take about four seconds to load and it is costing us on paid traffic.',
    payload: { services: ['Redesign', 'E-commerce'] },
    createdAt: daysAgo(6),
  },
  {
    kind: LeadKind.PROJECT_ENQUIRY,
    status: LeadStatus.PROPOSAL_SENT,
    name: 'Marcus Hale',
    email: 'marcus@halcyoninteriors.example',
    company: 'Halcyon Interiors',
    budget: 'Over $10,000',
    message: 'We need the site to justify a premium fee. Currently on a template that undersells the studio.',
    payload: { services: ['New website'] },
    createdAt: daysAgo(14),
  },
  {
    kind: LeadKind.PROJECT_ENQUIRY,
    status: LeadStatus.WON,
    name: 'Tom Whitfield',
    email: 'tom@ridgelineroofing.example',
    company: 'Ridgeline Roofing',
    budget: '$1,000 - $2,500',
    message: 'We buy shared leads from a broker and want to generate our own instead.',
    payload: { services: ['New website', 'SEO'] },
    createdAt: daysAgo(48),
  },
  {
    kind: LeadKind.PROJECT_ENQUIRY,
    status: LeadStatus.SPAM,
    name: 'SEO Services',
    email: 'outreach@example.invalid',
    message: 'We can get you to page one of Google guaranteed. Reply for our rate card.',
    payload: { services: [] },
    spamScore: 92,
    createdAt: daysAgo(3),
  },
];

const bookings = [
  {
    status: LeadStatus.NEW,
    name: 'Susan Okafor',
    email: 'susan@meridiancapital.example',
    company: 'Meridian Capital Partners',
    phone: '+1 415 555 0148',
    message: 'Independent advisory firm. Our site reads like a brochure from a decade ago.',
    projectType: 'Redesign of an existing site',
    preferredDate: daysAgo(-3),
    preferredWindow: 'Morning (9am - 12pm)',
    timezone: 'Pacific (PT)',
    createdAt: daysAgo(2),
  },
  {
    status: LeadStatus.QUALIFIED,
    name: 'Daniel Kestrel',
    email: 'daniel@voltacharge.example',
    company: 'Volta Charge',
    phone: '+1 503 555 0173',
    message: 'Our engineers explain the product better than our website does.',
    projectType: 'Website with custom functionality',
    preferredDate: daysAgo(-6),
    preferredWindow: 'Late afternoon (3pm - 6pm)',
    timezone: 'Eastern (ET)',
    createdAt: daysAgo(9),
  },
];

const OWNER_EMAIL = (process.env.ADMIN_EMAIL ?? 'owner@vantagestudio.com').toLowerCase();
const DEFAULT_SEED_PASSWORD = process.env.SEED_USER_PASSWORD ?? 'Vantage123!';

async function seedUsers() {
  const hashedPassword = await bcrypt.hash(DEFAULT_SEED_PASSWORD, 10);

  const users = [
    {
      email: OWNER_EMAIL,
      name: 'Studio Owner',
      role: Role.OWNER,
      password: hashedPassword,
    },
    {
      email: 'admin@vantagestudio.com',
      name: 'Studio Admin',
      role: Role.ADMIN,
      password: hashedPassword,
    },
    {
      email: 'editor@vantagestudio.com',
      name: 'Studio Editor',
      role: Role.EDITOR,
      password: hashedPassword,
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: { email_role: { email: user.email, role: user.role } },
      update: { 
        name: user.name, 
        role: user.role, 
        password: user.password, 
        isActive: true 
      },
      create: { 
        ...user, 
        isActive: true 
      },
    });
  }
  
  console.log(`  upserted ${users.length} admin users with password authentication`);
  for (const user of users) {
    console.log(`    ${user.role.padEnd(6)} ${user.email}`);
  }
}

async function main() {
  console.log('Seeding database...');

  await seedUsers();

  await prisma.leadEvent.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.lead.deleteMany();
  console.log('  cleared existing lead data');

  for (const entry of enquiries) {
    const { createdAt, payload, ...rest } = entry;
    const lead = await prisma.lead.create({
      data: {
        ...rest,
        payload,
        createdAt,
        updatedAt: createdAt,
        retentionExpiresAt: retentionFrom(createdAt),
        events: {
          create: [{ type: LeadEventType.CREATED, meta: { kind: entry.kind }, createdAt }],
        },
      },
    });

    if (entry.status !== LeadStatus.NEW) {
      await prisma.leadEvent.create({
        data: {
          leadId: lead.id,
          type: entry.status === LeadStatus.SPAM ? LeadEventType.MARKED_SPAM : LeadEventType.STATUS_CHANGED,
          meta: { from: LeadStatus.NEW, to: entry.status },
          actorEmail: 'seed@local',
        },
      });
    }
  }
  console.log(`  created ${enquiries.length} project enquiries`);

  for (const entry of bookings) {
    const { createdAt, preferredDate, preferredWindow, timezone, projectType, ...rest } = entry;
    await prisma.lead.create({
      data: {
        ...rest,
        kind: LeadKind.DISCOVERY_CALL,
        payload: {
          projectType,
          preferredDate: preferredDate.toISOString().slice(0, 10),
          preferredWindow,
          timezone,
        },
        createdAt,
        updatedAt: createdAt,
        retentionExpiresAt: retentionFrom(createdAt),
        booking: { create: { preferredDate, preferredWindow, timezone, projectType } },
        events: {
          create: [{ type: LeadEventType.CREATED, meta: { kind: LeadKind.DISCOVERY_CALL }, createdAt }],
        },
      },
    });
  }
  console.log(`  created ${bookings.length} discovery call bookings`);

  const total = await prisma.lead.count();
  const userCount = await prisma.user.count();
  console.log(`\nDone. ${total} leads and ${userCount} users in the database.`);
  console.log(`\nSign in at /login with:`);
  console.log(`- Email: ${OWNER_EMAIL}`);
  console.log(`- Password: ${DEFAULT_SEED_PASSWORD}`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });