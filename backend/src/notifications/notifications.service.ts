import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private prisma: PrismaService,
    private mailService: MailService,
  ) {}

  // Admin-facing system notifications are stored with userId: null - distinct
  // from any future per-donor personal notifications, which would carry a
  // real userId. Never let a notification failure break the calling
  // operation (a signup/donation/etc. must still succeed even if this fails).
  async notifyAdmins(title: string, message: string): Promise<void> {
    try {
      await this.prisma.notification.create({
        data: { title, message, userId: null },
      });
    } catch (err) {
      this.logger.warn(
        `Failed to record admin notification "${title}": ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  // Separate from notifyAdmins() above (in-app only) - used for events where
  // an admin should be alerted even if they aren't currently looking at the
  // dashboard, e.g. a new donation coming in. Never let a mail failure break
  // the calling operation.
  async notifyAdminsByEmail(subject: string, html: string): Promise<void> {
    try {
      const admins = await this.prisma.admin.findMany({
        select: { email: true },
      });
      for (const admin of admins) {
        await this.mailService.sendMail(admin.email, subject, html);
      }
    } catch (err) {
      this.logger.warn(
        `Failed to email admins "${subject}": ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  async findForAdmin() {
    return this.prisma.notification.findMany({
      where: { userId: null },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
  }

  async unreadCount() {
    return this.prisma.notification.count({
      where: { userId: null, read: false },
    });
  }

  async markRead(id: string) {
    return this.prisma.notification.update({
      where: { id },
      data: { read: true },
    });
  }

  async markAllRead() {
    await this.prisma.notification.updateMany({
      where: { userId: null, read: false },
      data: { read: true },
    });
    return { success: true };
  }
}
