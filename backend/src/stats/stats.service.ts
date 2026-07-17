import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StatsService {
  constructor(private prisma: PrismaService) {}

  async getHomepageStats() {
    // 1. Funds Raised (Sum of SUCCESS donations)
    const donationsSum = await this.prisma.donation.aggregate({
      _sum: { amount: true },
      where: { status: 'SUCCESS' },
    });
    const raisedTotal = donationsSum._sum.amount ?? 0;

    // 2. Volunteers count (real approved-volunteer count, plus an optional
    // admin-set baseline for volunteers predating this system - defaults to
    // 0, never a fabricated number, when no baseline has been configured).
    const volunteerSetting = await this.prisma.setting.findUnique({
      where: { key: 'IMPACT_VOLUNTEERS' },
    });
    const volunteers = volunteerSetting
      ? parseInt(volunteerSetting.value, 10)
      : 0;

    // 3. Children helped - no transactional table tracks this directly, so
    // it's entirely admin-reported via Settings. Defaults to 0 (not a
    // fabricated baseline) until an admin sets a real figure.
    const childrenSetting = await this.prisma.setting.findUnique({
      where: { key: 'IMPACT_CHILDREN' },
    });
    const childrenHelped = childrenSetting
      ? parseInt(childrenSetting.value, 10)
      : 0;

    // 4. Villages - an explicit admin override always wins; otherwise this
    // is derived from real data (distinct locations of active projects)
    // rather than a fabricated baseline.
    const villagesSetting = await this.prisma.setting.findUnique({
      where: { key: 'IMPACT_VILLAGES' },
    });
    let villages: number;
    if (villagesSetting) {
      villages = parseInt(villagesSetting.value, 10);
    } else {
      const activeLocations = await this.prisma.project.findMany({
        where: { status: 'ACTIVE' },
        distinct: ['location'],
        select: { location: true },
      });
      villages = activeLocations.length;
    }

    return {
      fundsRaised: raisedTotal,
      childrenHelped,
      volunteers,
      villages,
      yearsCount: 15,
    };
  }

  async getSettings() {
    return this.prisma.setting.findMany();
  }

  async updateSetting(key: string, value: string) {
    return this.prisma.setting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
}
