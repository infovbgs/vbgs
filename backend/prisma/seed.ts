import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Clear tables
  try {
    await prisma.auditLog.deleteMany({});
    await prisma.donationReceipt.deleteMany({});
    await prisma.transaction.deleteMany({});
    await prisma.donation.deleteMany({});
    await prisma.projectImage.deleteMany({});
    await prisma.project.deleteMany({});
    await prisma.admin.deleteMany({});
    await prisma.role.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.setting.deleteMany({});
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.log('Error clearing tables, might be empty:', msg);
  }

  // Seed Roles
  const superAdminRole = await prisma.role.create({
    data: { name: 'SUPER_ADMIN', description: 'Full access' },
  });

  // Seed default admin using credentials loaded from environment variables
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD environment variables must be defined in the .env file');
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 10);
  await prisma.admin.create({
    data: {
      email: adminEmail,
      password: hashedPassword,
      name: 'Super Admin',
      roleId: superAdminRole.id,
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
