import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const emailRaw = process.env.OWNER_EMAIL || 'admin.shahinmotors@gmail.com';
  const email = emailRaw.trim().toLowerCase();
  const name = (process.env.OWNER_NAME || 'SHAHIN Motors Owner').trim();
  const password = process.env.OWNER_PASSWORD || 'password';
  const role = (process.env.OWNER_ROLE || 'OWNER').toUpperCase();

  console.log('========================================================');
  console.log('       SHAHIN Motors — Secure Owner Account Creation    ');
  console.log('========================================================\n');
  console.log(`Target Email:  ${email}`);
  console.log(`Assigned Role: ${role}`);
  console.log(`Display Name:  ${name}`);

  // 1. Check whether the account already exists before creating
  const existingUser = await prisma.adminUser.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      tokenVersion: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (existingUser) {
    console.log(`\n[NOTICE] Account with email "${email}" already exists.`);
    console.log(`Account ID:     ${existingUser.id}`);
    console.log(`Current Role:   ${existingUser.role}`);
    console.log(`Token Version:  ${existingUser.tokenVersion}`);
    console.log('Password has NOT been changed. No duplicates or modifications made.\n');
    return;
  }

  // 2. Hash password with project standard 12 salt rounds
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(password, saltRounds);

  // 3. Create account with OWNER role
  const newUser = await prisma.adminUser.create({
    data: {
      email,
      name,
      passwordHash,
      role,
      tokenVersion: 1,
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      tokenVersion: true,
      createdAt: true,
    },
  });

  console.log('\n[SUCCESS] New owner account created successfully:');
  console.log(`Account ID:    ${newUser.id}`);
  console.log(`Email:         ${newUser.email}`);
  console.log(`Name:          ${newUser.name}`);
  console.log(`Role:          ${newUser.role}`);
  console.log(`Token Version: ${newUser.tokenVersion}`);
  console.log(`Created At:    ${newUser.createdAt.toISOString()}`);
  console.log('\n[SECURITY NOTE] Plaintext password and password hash are omitted from logs.');
}

main()
  .catch((e) => {
    console.error('Account creation error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
