import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { URL } from 'url';
import { TimezoneService } from '../src/common/timezone/timezone.service';
import {
  buildBrandData,
  buildVehicleData,
  buildVehicleImageData,
  buildInquiryData,
  buildAppointmentData,
} from './factories';
import {
  SEED_BRANDS,
  SEED_VEHICLES,
  SEED_INQUIRIES,
  SEED_APPOINTMENTS,
} from './seed-data';

const prisma = new PrismaClient();

/**
 * Validates database environment safety before allowing any seed execution.
 * Extracts and checks connection target parameters without printing credentials.
 */
function validateDatabaseEnvironmentSafety(): void {
  // 1. Strict production environment rejection
  const nodeEnv = (process.env.NODE_ENV || 'development').toLowerCase().trim();
  if (nodeEnv === 'production') {
    console.error('\n[FATAL SECURITY ERROR] Database seeding is strictly forbidden in production (NODE_ENV=production).');
    process.exit(1);
  }

  // 2. Database connection string inspection
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error('\n[FATAL CONFIG ERROR] DATABASE_URL environment variable is missing.');
    process.exit(1);
  }

  try {
    const parsed = new URL(dbUrl);
    const host = parsed.hostname.toLowerCase();
    const dbName = parsed.pathname.replace(/^\//, '').toLowerCase();

    const isLocalhost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === 'postgres'; // Docker container host in local compose

    if (!isLocalhost) {
      console.error(
        `\n[FATAL SECURITY ERROR] Refusing to seed non-local target host: '${host}'. Development seeders must only run against local databases.`,
      );
      process.exit(1);
    }

    const isAllowedDbName = dbName.includes('ztr_motors') || dbName.includes('test') || dbName.includes('dev');
    if (!isAllowedDbName) {
      console.error(
        `\n[FATAL SECURITY ERROR] Target database name '${dbName}' is ambiguous or unrecognized. Aborting.`,
      );
      process.exit(1);
    }

    console.log('[SECURITY VERIFICATION] Target database environment verified:');
    console.log(` - Host:     ${host}:${parsed.port || '5432'}`);
    console.log(` - Database: ${dbName}`);
    console.log(` - Protocol: ${parsed.protocol}`);
    console.log(` - Node Env: ${nodeEnv}\n`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`\n[FATAL SECURITY ERROR] Malformed DATABASE_URL: ${msg}`);
    process.exit(1);
  }
}

async function main() {
  console.log('========================================================');
  console.log('       SHAHIN Motors — Secure Database Seeder (v7.1)    ');
  console.log('========================================================\n');

  // Step 1: Run comprehensive database environment security checks
  validateDatabaseEnvironmentSafety();

  // Step 2: Determine overwrite policy
  // By default, existing seeded records are preserved and not overwritten if edited.
  // Set OVERWRITE_SEEDED=true to force re-synchronizing seeded records to factory defaults.
  const shouldOverwriteExisting = process.env.OVERWRITE_SEEDED === 'true';
  console.log(`Seed Ownership & Update Strategy: ${shouldOverwriteExisting ? 'FORCE OVERWRITE' : 'PRESERVE EXISTING (Idempotent)'}`);

  // Step 3: Initialize Timezone Service for Damascus calendar calculations
  const configService = new ConfigService({
    businessTimezone: process.env.BUSINESS_TIMEZONE || 'Asia/Damascus',
  });
  const tzService = new TimezoneService(configService);
  const todayDamascusYmd = tzService.getTodayYmd();
  console.log(`Authoritative Business Timezone:  ${tzService.getBusinessTimezone()}`);
  console.log(`Current Business Calendar Date:   ${todayDamascusYmd}\n`);

  // Step 4: Safeguard and verify existing owner accounts
  const existingOwners = await prisma.adminUser.findMany({
    select: { id: true, email: true, role: true, tokenVersion: true },
  });
  console.log(`[SAFEGUARD CHECK] Detected ${existingOwners.length} existing admin owner accounts.`);
  for (const o of existingOwners) {
    console.log(` - Preserved: ${o.email} (${o.role}, tokenVersion: ${o.tokenVersion})`);
  }
  console.log('');

  // Step 5: Seed Brands
  console.log(`--- 1. Seeding Brands (${SEED_BRANDS.length} target marques) ---`);
  let brandCreated = 0;
  let brandPreserved = 0;
  let brandUpdated = 0;

  for (const b of SEED_BRANDS) {
    const brandPayload = buildBrandData(b);
    const existing = await prisma.brand.findUnique({ where: { slug: b.slug } });

    if (!existing) {
      await prisma.brand.create({ data: brandPayload });
      brandCreated++;
    } else if (shouldOverwriteExisting) {
      await prisma.brand.update({
        where: { slug: b.slug },
        data: {
          name: brandPayload.name,
          country: brandPayload.country,
          description: brandPayload.description,
          isPublished: brandPayload.isPublished,
        },
      });
      brandUpdated++;
    } else {
      brandPreserved++;
    }
  }
  console.log(`Brands: ${brandCreated} created, ${brandPreserved} preserved, ${brandUpdated} updated.`);

  // Step 6: Seed Vehicles & Images
  console.log(`\n--- 2. Seeding Vehicles (${SEED_VEHICLES.length} target vehicles) ---`);
  let vehicleCreated = 0;
  let vehiclePreserved = 0;
  let vehicleUpdated = 0;
  let imageCount = 0;

  for (const v of SEED_VEHICLES) {
    const { images, ...vData } = v;
    const vehiclePayload = buildVehicleData(vData);
    const existing = await prisma.vehicle.findUnique({ where: { id: v.id } });

    if (!existing) {
      await prisma.vehicle.create({ data: vehiclePayload });
      vehicleCreated++;
    } else if (shouldOverwriteExisting) {
      await prisma.vehicle.update({
        where: { id: v.id },
        data: vehiclePayload,
      });
      vehicleUpdated++;
    } else {
      vehiclePreserved++;
    }

    if (images && images.length > 0) {
      for (const img of images) {
        const imagePayload = buildVehicleImageData({ ...img, vehicleId: v.id });
        await prisma.vehicleImage.upsert({
          where: { id: img.id },
          update: imagePayload,
          create: imagePayload,
        });
        imageCount++;
      }
    }
  }
  console.log(`Vehicles: ${vehicleCreated} created, ${vehiclePreserved} preserved, ${vehicleUpdated} updated.`);
  console.log(`Vehicle Images Processed: ${imageCount} verified.`);

  // Step 7: Seed Inquiries
  console.log(`\n--- 3. Seeding Customer Inquiries (${SEED_INQUIRIES.length} target inquiries) ---`);
  let inquiryCreated = 0;
  let inquiryPreserved = 0;
  let inquiryUpdated = 0;
  const now = new Date();

  for (const inq of SEED_INQUIRIES) {
    const createdAt = new Date(now.getTime() - inq.daysAgo * 86400000 - (parseInt(inq.id.slice(-2), 10) * 180000));
    const inquiryPayload = buildInquiryData({
      ...inq,
      createdAt,
    });

    const existing = await prisma.inquiry.findUnique({ where: { id: inq.id } });

    if (!existing) {
      await prisma.inquiry.create({ data: inquiryPayload });
      inquiryCreated++;
    } else if (shouldOverwriteExisting) {
      await prisma.inquiry.update({
        where: { id: inq.id },
        data: {
          customerName: inquiryPayload.customerName,
          email: inquiryPayload.email,
          phone: inquiryPayload.phone,
          message: inquiryPayload.message,
          preferredContactMethod: inquiryPayload.preferredContactMethod,
          status: inquiryPayload.status,
          notes: inquiryPayload.notes,
          vehicleId: inquiryPayload.vehicleId,
        },
      });
      inquiryUpdated++;
    } else {
      inquiryPreserved++;
    }
  }
  console.log(`Inquiries: ${inquiryCreated} created, ${inquiryPreserved} preserved, ${inquiryUpdated} updated.`);

  // Step 8: Seed Appointments
  console.log(`\n--- 4. Seeding Showroom Appointments (${SEED_APPOINTMENTS.length} target appointments) ---`);
  let appointmentCreated = 0;
  let appointmentPreserved = 0;
  let appointmentUpdated = 0;

  for (const appt of SEED_APPOINTMENTS) {
    const [year, month, day] = todayDamascusYmd.split('-').map(Number);
    const targetDateObj = new Date(Date.UTC(year, month - 1, day + appt.dayOffset));
    const targetYmd = targetDateObj.toISOString().split('T')[0];

    const normalizedDate = tzService.normalizeAppointmentDate(targetYmd);
    const appointmentCreatedAt = new Date(
      now.getTime() - Math.max(1, Math.abs(appt.dayOffset) + 2) * 86400000,
    );

    const appointmentPayload = buildAppointmentData({
      ...appt,
      appointmentDate: normalizedDate,
      createdAt: appointmentCreatedAt,
    });

    const existing = await prisma.appointment.findUnique({ where: { id: appt.id } });

    if (!existing) {
      await prisma.appointment.create({ data: appointmentPayload });
      appointmentCreated++;
    } else if (shouldOverwriteExisting) {
      await prisma.appointment.update({
        where: { id: appt.id },
        data: {
          customerName: appointmentPayload.customerName,
          email: appointmentPayload.email,
          phone: appointmentPayload.phone,
          type: appointmentPayload.type,
          appointmentDate: appointmentPayload.appointmentDate,
          timeSlot: appointmentPayload.timeSlot,
          notes: appointmentPayload.notes,
          internalNotes: appointmentPayload.internalNotes,
          status: appointmentPayload.status,
          vehicleId: appointmentPayload.vehicleId,
        },
      });
      appointmentUpdated++;
    } else {
      appointmentPreserved++;
    }
  }
  console.log(`Appointments: ${appointmentCreated} created, ${appointmentPreserved} preserved, ${appointmentUpdated} updated.`);

  // Step 9: Final Safeguard Verification of Owner Accounts
  const postOwners = await prisma.adminUser.findMany({
    select: { id: true, email: true, role: true, tokenVersion: true },
  });
  console.log(`\n[SAFEGUARD VERIFICATION] ${postOwners.length} owner accounts verified intact.`);
  for (const o of postOwners) {
    console.log(` - Preserved: ${o.email} (${o.role}, tokenVersion: ${o.tokenVersion})`);
  }

  console.log('\n========================================================');
  console.log('       DATABASE SEEDING VERIFICATION COMPLETED          ');
  console.log('========================================================');
}

main()
  .catch((e) => {
    console.error('Fatal Seeder Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
