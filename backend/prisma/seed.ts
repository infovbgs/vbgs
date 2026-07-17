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
    await prisma.rolePermission.deleteMany({});
    await prisma.permission.deleteMany({});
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
  await prisma.role.create({
    data: { name: 'ADMIN', description: 'Management access' },
  });
  await prisma.role.create({
    data: { name: 'EDITOR', description: 'Content editing' },
  });

  // Seed default admin
  const hashedPassword = await bcrypt.hash('secret123', 10);
  await prisma.admin.create({
    data: {
      email: 'admin@vbgsfoundation.org',
      password: hashedPassword,
      name: 'Super Admin',
      roleId: superAdminRole.id,
    },
  });

  // Seed Projects
  const project1 = await prisma.project.create({
    data: {
      title: "Chintapalli's Government School Library",
      slug: 'chintapalli-school-library',
      description:
        "Books, shelving and a reading room for 340 students. The school's only book cupboard was damaged in last year's floods. This project funds a proper reading room, 1,200 books, and weekend reading circles.",
      goalAmount: 1000000.0,
      collectedAmount: 680000.0,
      status: 'ACTIVE',
      category: 'education',
      location: 'Andhra Pradesh',
      supporters: 214,
    },
  });

  await prisma.project.create({
    data: {
      title: 'Tribal School Supplies & Uniforms',
      slug: 'tribal-education-drive',
      description:
        'Providing durable school kits, warm sweaters, and umbrellas to first-generation learners in remote forest hamlets ahead of the monsoon season.',
      goalAmount: 1500000.0,
      collectedAmount: 1250000.0,
      status: 'ACTIVE',
      category: 'education',
      location: 'Madhya Pradesh',
      supporters: 382,
    },
  });

  await prisma.project.create({
    data: {
      title: 'Mobile Health Clinics for Hill Tribes',
      slug: 'mobile-health-clinic',
      description:
        'Funding medical vans carrying basic diagnostic kits, generic medicines, and practitioners to villages without primary health centers.',
      goalAmount: 2500000.0,
      collectedAmount: 1800000.0,
      status: 'ACTIVE',
      category: 'medical',
      location: 'Odisha',
      supporters: 451,
    },
  });

  await prisma.project.create({
    data: {
      title: 'Mid-Day Child Nutrition Drive',
      slug: 'slum-midday-meals',
      description:
        'Providing daily, nutrient-dense hot lunches to children fighting acute malnutrition in urban outskirts and temporary labor colonies.',
      goalAmount: 1000000.0,
      collectedAmount: 950000.0,
      status: 'ACTIVE',
      category: 'food',
      location: 'New Delhi',
      supporters: 198,
    },
  });

  await prisma.project.create({
    data: {
      title: 'Sewing Machines & Skill Center for Widows',
      slug: 'widow-vocational-skills',
      description:
        'Setting up a local training hub and donating industrial sewing machines to help widowed women build sustainable livelihoods.',
      goalAmount: 1200000.0,
      collectedAmount: 750000.0,
      status: 'ACTIVE',
      category: 'empowerment',
      location: 'Uttar Pradesh',
      supporters: 140,
    },
  });

  // Seed initial donations to make the Live Impact strip show ₹1.2 Cr raised
  await prisma.user.create({
    data: {
      email: 'donor@example.com',
      name: 'Ramesh Iyer',
      phone: '+919999999999',
    },
  });

  // Large donation to match ₹1.2 Crore raised (12 million INR)
  await prisma.donation.create({
    data: {
      amount: 12000000.0, // ₹1.2 Cr
      status: 'SUCCESS',
      donorName: 'Ramesh Iyer',
      donorEmail: 'donor@example.com',
      projectId: project1.id,
    },
  });

  // Seed test settings for stats overrides
  await prisma.setting.create({
    data: {
      key: 'IMPACT_CHILDREN',
      value: '12000',
      description: 'Children helped counter override',
    },
  });

  await prisma.setting.create({
    data: {
      key: 'IMPACT_VOLUNTEERS',
      value: '300',
      description: 'Volunteers counter override',
    },
  });

  await prisma.setting.create({
    data: {
      key: 'IMPACT_VILLAGES',
      value: '120',
      description: 'Villages counter override',
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
