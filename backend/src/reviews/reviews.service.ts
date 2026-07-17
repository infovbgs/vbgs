import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto, UpdateReviewStatusDto } from './dto/review.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReviewsService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
  ) {}

  // Role is never taken from the client - it's derived from what the user
  // has actually done on the platform at submission time, so "Monthly
  // Donor" etc. can't be self-declared.
  private async resolveRole(userId: string): Promise<string> {
    const monthlyDonation = await this.prisma.donation.findFirst({
      where: { userId, status: 'SUCCESS', isMonthly: true },
      select: { id: true },
    });
    if (monthlyDonation) return 'Monthly Donor';

    const donation = await this.prisma.donation.findFirst({
      where: { userId, status: 'SUCCESS' },
      select: { id: true },
    });
    if (donation) return 'Donor';

    return 'Community Member';
  }

  // A user has at most one review - resubmitting edits it and resets it to
  // PENDING so admins re-review the new content rather than it silently
  // staying APPROVED with different text.
  async create(userId: string, name: string, dto: CreateReviewDto) {
    const role = await this.resolveRole(userId);
    const existing = await this.prisma.review.findFirst({ where: { userId } });

    const review = existing
      ? await this.prisma.review.update({
          where: { id: existing.id },
          data: { quote: dto.quote, role, name, status: 'PENDING' },
        })
      : await this.prisma.review.create({
          data: { userId, name, quote: dto.quote, role, status: 'PENDING' },
        });

    void this.notifications.notifyAdmins(
      existing ? 'Review resubmitted for approval' : 'New review submitted',
      `${name} ${existing ? 'updated their' : 'submitted a'} review pending approval.`,
    );

    return review;
  }

  async findApproved() {
    return this.prisma.review.findMany({
      where: { status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        role: true,
        quote: true,
        createdAt: true,
      },
    });
  }

  async findMine(userId: string) {
    return this.prisma.review.findFirst({ where: { userId } });
  }

  async findAllAdmin() {
    return this.prisma.review.findMany({
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { email: true } } },
    });
  }

  async updateStatus(id: string, dto: UpdateReviewStatusDto) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return this.prisma.review.update({
      where: { id },
      data: { status: dto.status },
    });
  }

  async remove(id: string) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) {
      throw new NotFoundException('Review not found');
    }
    return this.prisma.review.delete({ where: { id } });
  }
}
