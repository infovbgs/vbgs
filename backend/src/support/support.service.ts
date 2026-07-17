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

    // Send confirmation email to inquirer
    const confirmationHtml = `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Inquiry Confirmed</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 18px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif;">Hello ${contact.name},</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Thank you for contacting us. We have successfully received your message. Our support team is reviewing it and will get back to you within 24 to 48 hours.
      </p>
      
      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
        <h3 style="margin-top: 0; margin-bottom: 12px; font-size: 13px; text-transform: uppercase; letter-spacing: 1px; color: #718096; font-weight: 700;">Copy of Your Message</h3>
        <p style="font-size: 14px; margin: 4px 0; color: #0E1729;"><strong>Subject:</strong> ${contact.subject || 'General Inquiry'}</p>
        <p style="font-size: 14px; margin: 4px 0 16px 0; color: #4A5568; white-space: pre-wrap;">${contact.message}</p>
      </div>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
    </div>
  </div>
</div>
`;
    try {
      await this.mailService.sendMail(
        contact.email,
        'We Have Received Your Message - VBGS Charitable Trust',
        confirmationHtml,
      );
    } catch (err) {
      console.error(`Failed to send contact confirmation email to ${contact.email}:`, err);
    }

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
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Inquiry Response</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 18px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif;">Dear ${contact.name},</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Thank you for reaching out to VBGS Charitable Trust. Here is our official response regarding your inquiry:
      </p>
      
      <div style="background-color: #F8FAFC; border-left: 4px solid #C5A880; border-top: 1px solid #E2E8F0; border-right: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; border-radius: 4px 12px 12px 4px; padding: 20px; margin-bottom: 32px; font-size: 14.5px; line-height: 1.6; color: #1E293B; white-space: pre-wrap;">${message}</div>
      
      <p style="font-size: 12.5px; color: #64748B; margin-top: 24px; border-top: 1px solid #E2E8F0; padding-top: 16px;">
        This is a response to your original message with subject: <strong>"${contact.subject || 'General Inquiry'}"</strong>.
      </p>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0 0 8px 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
      <p style="margin: 0;">If you have any further questions, feel free to reply to this email.</p>
    </div>
  </div>
</div>
`;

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
