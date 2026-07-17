// One-off reconciliation script.
//
// Context: Project.supporters used to only be set by an admin (a marketing
// baseline at project creation) and was never incremented by the donation
// flow. That gap is fixed in donations.service.ts going forward, but any
// SUCCESS donations already in the database before the fix never bumped
// their project's supporters count. This script corrects that for existing
// data without touching donations that happen after it runs (those already
// increment correctly on their own).
//
// It never lowers a project's supporters count - only raises it if real,
// distinct successful donors outnumber what's currently stored, so an
// admin-set baseline is preserved rather than overwritten.
//
// Run with: npx ts-node -r tsconfig-paths/register prisma/backfill-supporters.ts

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const donations = await prisma.donation.findMany({
    where: { status: 'SUCCESS', projectId: { not: null } },
    select: { projectId: true, donorEmail: true },
  });

  const donorsByProject = new Map<string, Set<string>>();
  for (const d of donations) {
    const projectId = d.projectId as string;
    const normalizedEmail = d.donorEmail.trim().toLowerCase();
    if (!donorsByProject.has(projectId)) {
      donorsByProject.set(projectId, new Set());
    }
    donorsByProject.get(projectId)!.add(normalizedEmail);
  }

  if (donorsByProject.size === 0) {
    console.log('No SUCCESS donations tied to a project found. Nothing to backfill.');
    return;
  }

  let updated = 0;
  let unchanged = 0;

  for (const [projectId, donorEmails] of donorsByProject) {
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, title: true, supporters: true },
    });
    if (!project) {
      console.warn(`Skipping unknown project id ${projectId} (referenced by a donation but not found).`);
      continue;
    }

    const realSupporters = donorEmails.size;
    if (realSupporters > project.supporters) {
      await prisma.project.update({
        where: { id: projectId },
        data: { supporters: realSupporters },
      });
      console.log(
        `Updated "${project.title}": supporters ${project.supporters} -> ${realSupporters} (${realSupporters} distinct successful donors on record)`,
      );
      updated += 1;
    } else {
      unchanged += 1;
    }
  }

  console.log(`\nDone. ${updated} project(s) updated, ${unchanged} already consistent.`);
}

main()
  .catch((e) => {
    console.error('Backfill failed:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
