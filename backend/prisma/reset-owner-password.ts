import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as readline from 'readline';

const prisma = new PrismaClient();

function promptSecure(query: string): Promise<string> {
  const isTTY = process.stdin.isTTY;

  return new Promise((resolve) => {
    if (!isTTY) {
      // Non-interactive or piped input stream
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: false,
      });
      process.stdout.write(query);
      rl.once('line', (line) => {
        rl.close();
        resolve(line.trim());
      });
      return;
    }

    // Interactive TTY: mask input with asterisks to prevent shoulder surfing
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    process.stdout.write(query);

    // Override write to mask characters
    const originalWrite = (rl as any)._writeToOutput;
    (rl as any)._writeToOutput = function _writeToOutput(stringToWrite: string) {
      if (
        stringToWrite.includes('\r') ||
        stringToWrite.includes('\n')
      ) {
        process.stdout.write('\n');
      } else if (stringToWrite.charCodeAt(0) === 13 || stringToWrite.charCodeAt(0) === 10) {
        process.stdout.write('\n');
      } else {
        process.stdout.write('*');
      }
    };

    rl.once('line', (line) => {
      (rl as any)._writeToOutput = originalWrite;
      rl.close();
      resolve(line.trim());
    });
  });
}

async function main() {
  const email = (process.env.OWNER_EMAIL || 'owner@ztrmotors.com').trim().toLowerCase();

  console.log('========================================================');
  console.log('       ZTR Motors — Secure Owner Password Reset CLI     ');
  console.log('========================================================\n');
  console.log(`Target Owner Account: ${email}`);

  // 1. Verify that the owner account exists - STRICTLY do NOT create a new account
  const existingUser = await prisma.adminUser.findUnique({
    where: { email },
  });

  if (!existingUser) {
    console.error(`\n[FATAL ERROR] No account found with email "${email}".`);
    console.error('This tool only resets passwords for existing accounts and never creates new ones.');
    process.exit(1);
  }

  console.log(`Found Account ID:     ${existingUser.id}`);
  console.log(`Current TokenVersion: ${existingUser.tokenVersion}\n`);

  // 2. Read new password securely (from env if passed, or via secure prompt)
  let newPassword = process.env.NEW_OWNER_PASSWORD?.trim();

  if (!newPassword) {
    newPassword = await promptSecure('Enter new password (minimum 8 characters): ');
  }

  // 3. Validation
  if (!newPassword || newPassword.length < 8) {
    console.error('\n[ERROR] Password must be at least 8 characters long. Aborting without changes.');
    process.exit(1);
  }

  // 4. Confirm password if interactive TTY and not provided via env
  if (process.stdin.isTTY && !process.env.NEW_OWNER_PASSWORD) {
    const confirmPassword = await promptSecure('Confirm new password: ');
    if (newPassword !== confirmPassword) {
      console.error('\n[ERROR] Passwords do not match. Aborting without changes.');
      process.exit(1);
    }
  }

  console.log('\nHashing password using bcrypt with 12 salt rounds...');
  const saltRounds = 12;
  const passwordHash = await bcrypt.hash(newPassword, saltRounds);

  // Clear memory variable reference
  newPassword = '';

  console.log('Updating database record and invalidating active sessions...');

  // 5. Update password and increment tokenVersion - touch NO OTHER fields
  const updatedUser = await prisma.adminUser.update({
    where: { id: existingUser.id },
    data: {
      passwordHash,
      tokenVersion: { increment: 1 },
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      tokenVersion: true,
      updatedAt: true,
    },
  });

  console.log('\n========================================================');
  console.log('        Password Reset Completed Successfully!          ');
  console.log('========================================================');
  console.log(`Account ID:           ${updatedUser.id}`);
  console.log(`Email:                ${updatedUser.email}`);
  console.log(`Name:                 ${updatedUser.name}`);
  console.log(`Role:                 ${updatedUser.role}`);
  console.log(`Previous Session:     TokenVersion ${existingUser.tokenVersion}`);
  console.log(`Current Session:      TokenVersion ${updatedUser.tokenVersion} (all previous sessions invalidated)`);
  console.log(`Updated At:           ${updatedUser.updatedAt.toISOString()}`);
  console.log('\nSecurity Note: Password was never logged or stored as plain text.');
  console.log('Only passwordHash and tokenVersion were modified in the database.\n');
}

main()
  .catch((e) => {
    console.error('\n[FATAL ERROR] An unexpected error occurred during password reset:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
