import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ContactDto, SubscribeDto } from './dto/support.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class SupportService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private mailService: MailService,
  ) {}

  private async sendToGoogleSheetsWebhook(
    type: 'contact' | 'newsletter',
    data: any,
  ) {
    const url = process.env.GOOGLE_SHEET_WEBHOOK_URL;
    if (!url) return;

    try {
      await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          timestamp: new Date().toISOString(),
          ...data,
        }),
      });
    } catch (err) {
      console.error('Failed to send lead to Google Sheets webhook:', err);
    }
  }

  async saveContact(dto: ContactDto) {
    const contact = await this.prisma.contact.create({
      data: {
        name: dto.name,
        email: dto.email,
        subject: dto.subject || '',
        message: dto.message,
      },
    });

    void this.notifications.notifyAdmins(
      'New contact message',
      `${contact.name}: ${contact.subject || 'General Inquiry'}`,
    );

    void this.sendToGoogleSheetsWebhook('contact', {
      name: contact.name,
      email: contact.email,
      subject: contact.subject,
      message: contact.message,
    });

    return contact;
  }

  async saveSubscriber(dto: SubscribeDto) {
    const existing = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      if (!existing.active) {
        const reactivated = await this.prisma.newsletterSubscriber.update({
          where: { email: dto.email },
          data: { active: true },
        });
        void this.notifications.notifyAdmins(
          'Newsletter subscriber returned',
          `${reactivated.email} resubscribed to updates.`,
        );
        void this.sendToGoogleSheetsWebhook('newsletter', {
          email: reactivated.email,
        });
        return reactivated;
      }
      return existing;
    }

    const subscriber = await this.prisma.newsletterSubscriber.create({
      data: {
        email: dto.email,
        active: true,
      },
    });

    void this.notifications.notifyAdmins(
      'New newsletter subscriber',
      `${subscriber.email} subscribed to updates.`,
    );

    void this.sendToGoogleSheetsWebhook('newsletter', {
      email: subscriber.email,
    });

    return subscriber;
  }

  async getContacts() {
    return this.prisma.contact.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async markContactRead(id: string, isRead: boolean) {
    return this.prisma.contact.update({
      where: { id },
      data: { isRead },
    });
  }

  async deleteContact(id: string) {
    return this.prisma.contact.delete({
      where: { id },
    });
  }

  async replyToContact(id: string, message: string) {
    const contact = await this.prisma.contact.findUnique({ where: { id } });
    if (!contact) {
      throw new NotFoundException('Contact message not found');
    }

    const html = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <p>Hi ${contact.name},</p>
        <p>Thank you for reaching out to VBGS Charitable Trust. Here's our response to your message:</p>
        <blockquote style="border-left: 3px solid #C9A227; margin: 16px 0; padding: 8px 16px; color: #333; white-space: pre-wrap;">${message}</blockquote>
        <p style="color: #888; font-size: 12px; margin-top: 24px;">This is a reply to your original message: "${contact.subject || 'General Inquiry'}"</p>
      </div>`;

    await this.mailService.sendMail(
      contact.email,
      `Re: ${contact.subject || 'Your message to VBGS Charitable Trust'}`,
      html,
    );

    return this.prisma.contact.update({
      where: { id },
      data: { replyMessage: message, repliedAt: new Date(), isRead: true },
    });
  }
}
