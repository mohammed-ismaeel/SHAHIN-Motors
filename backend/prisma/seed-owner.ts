import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.OWNER_EMAIL || 'owner@ztrmotors.com').trim().toLowerCase();
  const name = process.env.OWNER_NAME || 'Showroom Owner';

  // Read password from environment, or generate a cryptographically strong initial password
  let password = process.env.OWNER_PASSWORD;
  let isGenerated = false;

  if (!password || password.trim().length === 0) {
    password = crypto.randomBytes(16).toString('base64').replace(/[^a-zA-Z0-9]/g, 'X') + '!A9';
    isGenerated = true;
  }

  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  const owner = await prisma.adminUser.upsert({
    where: { email },
    update: {
      passwordHash,
      name,
      role: 'OWNER',
    },
    create: {
      email,
      name,
      passwordHash,
      role: 'OWNER',
    },
  });

  console.log('--- ZTR Motors Owner Provisioning ---');
  console.log(`Owner account ID: ${owner.id}`);
  console.log(`Owner email:      ${owner.email}`);
  console.log(`Owner name:       ${owner.name}`);
  console.log(`Owner role:       ${owner.role}`);

  if (isGenerated) {
    console.log('\n[CRITICAL NOTICE: INITIAL GENERATED PASSWORD]');
    console.log(`Password: ${password}`);
    console.log('Record this password in a secure password manager immediately.');
    console.log('To set a custom password, run with: OWNER_PASSWORD="your-secure-password" npm run seed:owner\n');
  } else {
    console.log('Password provisioned securely from environment configuration.\n');
  }

  console.log('Owner provisioning completed successfully.');
}

main()
  .catch((e) => {
    console.error('Owner provisioning error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
