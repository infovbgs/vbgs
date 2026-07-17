import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class NewsletterService {
  private readonly logger = new Logger(NewsletterService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  @Cron('0 12 5 * *')
  async handleDay5StoryCron() {
    await this.sendMonthlyStory();
  }

  @Cron('0 12 15 * *')
  async handleDay15ProjectsCron() {
    await this.sendProjectsAppeal();
  }

  @Cron('0 12 25 * *')
  async handleDay25ProjectsCron() {
    await this.sendProjectsAppeal();
  }

  async sendMonthlyStory() {
    const story = await this.prisma.blog.findFirst({
      where: { published: true },
      orderBy: { createdAt: 'desc' },
      include: { author: { select: { name: true } } },
    });

    if (!story) {
      this.logger.log('No published stories found to send; skipping monthly story email.');
      return { sent: 0 };
    }

    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      where: { active: true },
    });

    if (subscribers.length === 0) {
      this.logger.log('No active subscribers; skipping monthly story email.');
      return { sent: 0 };
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const dateStr = story.createdAt.toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const previewContent = story.excerpt || (story.content.replace(/<[^>]*>/g, '').slice(0, 400) + '...');

    const htmlTemplate = (subscriberEmail: string) => `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Monthly Impact Story</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 22px; margin-top: 0; margin-bottom: 12px; font-family: Georgia, serif; font-weight: 700; line-height: 1.3;">${story.title}</h2>
      <p style="color: #718096; font-size: 12px; margin-bottom: 24px; font-family: monospace; text-transform: uppercase; letter-spacing: 1px;">By ${story.author.name} · Published ${dateStr}</p>
      
      ${story.coverImage ? `<img src="${story.coverImage}" alt="${story.title}" style="width: 100%; height: auto; border-radius: 8px; margin-bottom: 24px; border: 1px solid #e2e8f0;" />` : ''}

      <div style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 32px;">
        ${previewContent}
      </div>

      <div style="text-align: center; margin-bottom: 16px;">
        <a href="${frontendUrl}/stories" style="display: inline-block; background-color: #0E1729; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(14, 23, 41, 0.15);">
          Read the Full Story
        </a>
      </div>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0 0 8px 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
      <p style="margin: 0;">You received this because you subscribed to the VBGS newsletter. <a href="${frontendUrl}/unsubscribe?email=${subscriberEmail}" style="color: #14B8A6; text-decoration: none;">Unsubscribe</a></p>
    </div>
  </div>
</div>
`;

    for (const subscriber of subscribers) {
      await this.mailService.sendMail(
        subscriber.email,
        `Monthly Impact Story: ${story.title}`,
        htmlTemplate(subscriber.email),
      );
    }

    this.logger.log(`Sent monthly story "${story.title}" to ${subscribers.length} subscribers.`);
    return { sent: subscribers.length };
  }

  async sendProjectsAppeal() {
    const activeProjects = await this.prisma.project.findMany({
      where: { status: 'ACTIVE' },
      take: 3,
      orderBy: { collectedAmount: 'asc' },
    });

    if (activeProjects.length === 0) {
      this.logger.log('No active projects found to send; skipping monthly projects appeal.');
      return { sent: 0 };
    }

    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      where: { active: true },
    });

    if (subscribers.length === 0) {
      this.logger.log('No active subscribers; skipping monthly projects appeal.');
      return { sent: 0 };
    }

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    let projectsHtml = '';
    for (const project of activeProjects) {
      const percentage = Math.min(Math.round((project.collectedAmount / project.goalAmount) * 100), 100);
      projectsHtml += `
<div style="margin-bottom: 32px; border-bottom: 1px solid #E2E8F0; padding-bottom: 24px; text-align: left;">
  <h3 style="color: #0E1729; font-size: 16px; margin-top: 0; margin-bottom: 8px; font-family: Georgia, serif; font-weight: 600;">${project.title}</h3>
  <p style="font-size: 14px; line-height: 1.5; color: #4A5568; margin-bottom: 12px;">${project.description}</p>
  
  <div style="font-size: 12px; font-family: monospace; margin-bottom: 6px; color: #718096; display: flex; justify-content: space-between;">
    <span>Raised: ₹${project.collectedAmount.toLocaleString('en-IN')}</span>
    <span style="float: right;">Goal: ₹${project.goalAmount.toLocaleString('en-IN')}</span>
  </div>
  
  <table style="width: 100%; background-color: #F1F5F9; border-collapse: collapse; border-radius: 4px; overflow: hidden; margin-bottom: 16px; height: 8px;">
    <tr>
      <td style="width: ${percentage}%; background-color: #14B8A6; padding: 0;"></td>
      <td style="width: ${100 - percentage}%; padding: 0;"></td>
    </tr>
  </table>

  <div>
    <a href="${frontendUrl}/donate?project=${project.id}" style="display: inline-block; background-color: #0E1729; color: #ffffff; padding: 10px 20px; font-size: 12px; font-weight: 600; text-decoration: none; border-radius: 6px; box-shadow: 0 2px 4px rgba(14, 23, 41, 0.1);">
      Donate to Cause &rarr;
    </a>
  </div>
</div>
`;
    }

    const htmlTemplate = (subscriberEmail: string) => `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Support Our Initiatives</p>
    </div>
    
    <div style="padding: 40px 32px; text-align: center;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif; font-weight: 700;">Ongoing Campaigns Needing Your Help</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 32px;">
        Here are our active projects on the ground. Your contribution, small or large, helps us make a massive difference in the lives of rural families.
      </p>

      ${projectsHtml}

      <div style="margin-top: 24px;">
        <a href="${frontendUrl}/donate" style="display: inline-block; background-color: #10B981; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.15);">
          Donate to General Fund
        </a>
      </div>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0 0 8px 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
      <p style="margin: 0;">You received this because you subscribed to the VBGS newsletter. <a href="${frontendUrl}/unsubscribe?email=${subscriberEmail}" style="color: #14B8A6; text-decoration: none;">Unsubscribe</a></p>
    </div>
  </div>
</div>
`;

    for (const subscriber of subscribers) {
      await this.mailService.sendMail(
        subscriber.email,
        'Support Our Ground Operations - Active Campaigns',
        htmlTemplate(subscriber.email),
      );
    }

    this.logger.log(`Sent monthly projects appeal to ${subscribers.length} subscribers.`);
    return { sent: subscribers.length };
  }


  async getSubscribers() {
    return this.prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  // Admin-authored one-off broadcast (distinct from the automated monthly
  // digest above) - lets an admin announce anything (an appeal, an event, an
  // update) to every active subscriber on demand.
  async sendCustomNewsletter(subject: string, body: string) {
    const subscribers = await this.prisma.newsletterSubscriber.findMany({
      where: { active: true },
    });

    for (const subscriber of subscribers) {
      const html = this.buildBroadcastHtml(subject, body, subscriber.email);
      await this.mailService.sendMail(subscriber.email, subject, html);
    }

    this.logger.log(
      `Sent broadcast "${subject}" to ${subscribers.length} subscribers.`,
    );

    return { sent: subscribers.length };
  }

  async unsubscribe(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const subscriber = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (!subscriber) {
      throw new Error('Subscriber not found');
    }

    if (!subscriber.active) {
      return { success: true, message: 'You have already unsubscribed.' };
    }

    await this.prisma.newsletterSubscriber.update({
      where: { email: normalizedEmail },
      data: { active: false },
    });

    return { success: true, message: 'Unsubscribed successfully.' };
  }

  async checkStatus(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const subscriber = await this.prisma.newsletterSubscriber.findUnique({
      where: { email: normalizedEmail },
    });

    if (!subscriber) {
      throw new Error('Subscriber not found');
    }

    return {
      email: subscriber.email,
      active: subscriber.active,
    };
  }

  private escapeHtml(input: string): string {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private buildBroadcastHtml(subject: string, body: string, subscriberEmail: string): string {
    const safeBody = this.escapeHtml(body).replace(/\n/g, '<br />');
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Official Announcement</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 20px; font-family: Georgia, serif; font-weight: 700; line-height: 1.3;">${this.escapeHtml(subject)}</h2>
      <div style="font-size: 15px; line-height: 1.6; color: #4A5568;">
        ${safeBody}
      </div>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0 0 8px 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
      <p style="margin: 0;">You received this because you subscribed to the VBGS newsletter. <a href="${frontendUrl}/unsubscribe?email=${subscriberEmail}" style="color: #14B8A6; text-decoration: none;">Unsubscribe</a></p>
    </div>
  </div>
</div>
`;
  }
}
