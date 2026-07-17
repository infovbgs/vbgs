import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayService } from '../payments/razorpay.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';
import { SubscribeDonationDto } from './dto/subscribe-donation.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { PdfService } from './pdf.service';
import { MailService } from '../mail/mail.service';
import * as path from 'path';
import * as fs from 'fs';

interface ChargeInput {
  amount: number;
  donorName: string;
  donorEmail: string;
  donorPhone?: string | null;
  projectId: string | null;
  isMonthly: boolean;
  subscriptionId?: string | null;
  gatewayPaymentId?: string;
  gatewayOrderId?: string;
  userId?: string | null;
}

@Injectable()
export class DonationsService {
  private readonly logger = new Logger(DonationsService.name);

  constructor(
    private prisma: PrismaService,
    private razorpay: RazorpayService,
    private notifications: NotificationsService,
    private pdfService: PdfService,
    private mailService: MailService,
  ) {}

  private async resolveProjectId(
    projectId: string | undefined,
  ): Promise<string | null> {
    if (!projectId) return null;
    const proj = await this.prisma.project.findFirst({
      where: { OR: [{ id: projectId }, { slug: projectId }] },
    });
    if (!proj) {
      throw new NotFoundException('Target campaign project not found');
    }
    return proj.id;
  }

  // Shared by the one-time donate flow and every recurring monthly charge
  // (triggered by the subscription.charged webhook), so both paths update
  // collectedAmount/supporters identically instead of two copies drifting.
  private async recordSuccessfulCharge(
    tx: Prisma.TransactionClient,
    input: ChargeInput,
  ) {
    const donation = await tx.donation.create({
      data: {
        amount: input.amount,
        donorName: input.donorName,
        donorEmail: input.donorEmail,
        donorPhone: input.donorPhone ?? undefined,
        projectId: input.projectId,
        isMonthly: input.isMonthly,
        subscriptionId: input.subscriptionId ?? undefined,
        userId: input.userId ?? undefined,
        status: 'SUCCESS',
      },
    });

    await tx.transaction.create({
      data: {
        donationId: donation.id,
        gateway: 'RAZORPAY',
        gatewayPaymentId:
          input.gatewayPaymentId ??
          'pay_' + Math.random().toString(36).substring(2, 11),
        gatewayOrderId:
          input.gatewayOrderId ??
          'order_' + Math.random().toString(36).substring(2, 11),
        status: 'SUCCESS',
      },
    });

    if (input.projectId) {
      const priorSuccessfulDonation = await tx.donation.findFirst({
        where: {
          projectId: input.projectId,
          donorEmail: input.donorEmail,
          status: 'SUCCESS',
          id: { not: donation.id },
        },
        select: { id: true },
      });

      await tx.project.update({
        where: { id: input.projectId },
        data: {
          collectedAmount: { increment: input.amount },
          ...(priorSuccessfulDonation ? {} : { supporters: { increment: 1 } }),
        },
      });
    }

    let projectTitle: string | null = null;
    if (input.projectId) {
      const proj = await tx.project.findUnique({
        where: { id: input.projectId },
        select: { title: true },
      });
      projectTitle = proj?.title || null;
    }

    const count = await tx.donationReceipt.count();
    const receiptNumber = `RECVBGS${(count + 1).toString().padStart(4, '0')}`;

    const fileName = `${receiptNumber}.pdf`;
    const outputPath = path.join(process.cwd(), 'public', 'receipts', fileName);

    // Fallback to local port if backend url is not configured
    const backendUrl = process.env.API_BASE_URL || 'http://localhost:5000';
    const pdfUrl = `${backendUrl}/public/receipts/${fileName}`;

    try {
      await this.pdfService.generateDonationReceipt(
        {
          receiptNumber,
          date: new Date(),
          donorName: input.donorName,
          donorEmail: input.donorEmail,
          donorPhone: input.donorPhone,
          amount: input.amount,
          currency: 'INR',
          projectName: projectTitle,
          gatewayPaymentId: input.gatewayPaymentId,
        },
        outputPath,
      );
    } catch (err) {
      this.logger.error(`Failed to generate PDF receipt: ${err}`);
      // Fallback but do not fail the transaction since payment was successful
    }

    const receipt = await tx.donationReceipt.create({
      data: { receiptNumber, donationId: donation.id, pdfUrl },
    });

    return { donation, receipt, outputPath, projectTitle };
  }

  // Creates a real Razorpay Order for the donor to pay against via Checkout.
  // No Donation row exists yet - nothing is recorded until the payment is
  // verified below.
  async createOrder(dto: CreateOrderDto) {
    const targetProjectId = await this.resolveProjectId(dto.projectId);
    const project = targetProjectId
      ? await this.prisma.project.findUnique({ where: { id: targetProjectId } })
      : null;

    const order = await this.razorpay.createOrder(dto.amount, 'INR', {
      projectId: targetProjectId ?? '',
      projectTitle: project?.title ?? 'General fund',
    });

    return {
      orderId: order.id,
      keyId: this.razorpay.keyId,
      amount: dto.amount,
      currency: 'INR',
    };
  }

  // Called by the frontend after Razorpay Checkout returns a successful
  // payment. The signature is verified server-side before anything is
  // written - the frontend can't fabricate a donation by just calling this
  // with made-up IDs, and gatewayPaymentId's DB-level unique constraint
  // stops the same real payment from being recorded twice (retry/replay).
  async verifyAndRecordDonation(dto: VerifyDonationDto, userId?: string) {
    const isValid = this.razorpay.verifyOrderPaymentSignature(
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
    if (!isValid) {
      throw new BadRequestException('Payment verification failed');
    }

    const existing = await this.prisma.transaction.findUnique({
      where: { gatewayPaymentId: dto.razorpayPaymentId },
      include: { donation: { include: { receipt: true } } },
    });
    if (existing?.donation.receipt) {
      return {
        donationId: existing.donation.id,
        amount: existing.donation.amount,
        donorName: existing.donation.donorName,
        receiptNumber: existing.donation.receipt.receiptNumber,
        pdfUrl: existing.donation.receipt.pdfUrl,
      };
    }

    const donorEmail = dto.donorEmail.trim().toLowerCase();
    const targetProjectId = await this.resolveProjectId(dto.projectId);

    const result = await this.prisma.$transaction(async (tx) => {
      const { donation, receipt, outputPath, projectTitle } = await this.recordSuccessfulCharge(tx, {
        amount: dto.amount,
        donorName: dto.donorName,
        donorEmail,
        donorPhone: dto.donorPhone,
        projectId: targetProjectId,
        isMonthly: false,
        gatewayPaymentId: dto.razorpayPaymentId,
        gatewayOrderId: dto.razorpayOrderId,
        userId,
      });

      return {
        donationId: donation.id,
        amount: donation.amount,
        donorName: donation.donorName,
        receiptNumber: receipt.receiptNumber,
        pdfUrl: receipt.pdfUrl,
        outputPath,
        projectTitle,
      };
    });

    void this.notifications.notifyAdmins(
      'New donation received',
      `${result.donorName} donated ₹${result.amount.toLocaleString('en-IN')}.`,
    );
    void this.notifications.notifyAdminsByEmail(
      'New donation received',
      this.buildDonationAlertHtml(
        result.donorName,
        result.amount,
        'One-time donation',
      ),
    );

    void this.sendDonorThankYouEmail({
      email: donorEmail,
      name: result.donorName,
      amount: result.amount,
      receiptNumber: result.receiptNumber,
      pdfPath: result.outputPath,
      projectName: result.projectTitle,
    });

    return {
      donationId: result.donationId,
      amount: result.amount,
      donorName: result.donorName,
      receiptNumber: result.receiptNumber,
      pdfUrl: result.pdfUrl,
    };
  }

  private buildDonationAlertHtml(
    donorName: string,
    amount: number,
    kind: string,
  ): string {
    return `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 24px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Admin Alert</h1>
    </div>
    
    <div style="padding: 32px;">
      <h2 style="color: #0E1729; font-size: 18px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif; font-weight: 700;">New Donation Received</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        A new donation has been successfully recorded in the system. Details are listed below:
      </p>
      
      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14.5px;">
          <tr>
            <td style="padding: 6px 0; color: #718096; width: 40%;">Donor Name:</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0E1729;">${donorName}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #718096;">Amount:</td>
            <td style="padding: 6px 0; font-weight: 700; color: #10B981;">₹${amount.toLocaleString('en-IN')}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #718096;">Type:</td>
            <td style="padding: 6px 0; color: #0E1729; font-weight: 600;">${kind}</td>
          </tr>
        </table>
      </div>
    </div>
  </div>
</div>
`;
  }

  // Sets up a real Razorpay recurring Subscription. The donor still has to
  // authorize it via Razorpay Checkout on the frontend (subscription_id
  // flow) - this only creates the Plan + Subscription and stores the
  // pledge as CREATED until the subscription.activated webhook fires.
  async subscribeMonthly(dto: SubscribeDonationDto, userId?: string) {
    const donorEmail = dto.donorEmail.trim().toLowerCase();
    const targetProjectId = await this.resolveProjectId(dto.projectId);

    const project = targetProjectId
      ? await this.prisma.project.findUnique({ where: { id: targetProjectId } })
      : null;

    const plan = await this.razorpay.createMonthlyPlan(
      dto.amount,
      'INR',
      project?.title ?? 'General fund',
    );

    const razorpaySubscription = await this.razorpay.createSubscription(
      plan.id,
      {
        donorName: dto.donorName,
        donorEmail,
        projectId: targetProjectId ?? '',
      },
    );

    const subscription = await this.prisma.subscription.create({
      data: {
        razorpaySubscriptionId: razorpaySubscription.id,
        razorpayPlanId: plan.id,
        status: 'CREATED',
        amount: dto.amount,
        currency: 'INR',
        donorName: dto.donorName,
        donorEmail,
        donorPhone: dto.donorPhone,
        projectId: targetProjectId,
        userId,
      },
    });

    return {
      subscriptionId: subscription.razorpaySubscriptionId,
      keyId: this.razorpay.keyId,
      amount: dto.amount,
    };
  }

  async handleRazorpayWebhook(rawBody: string, signature: string) {
    if (!this.razorpay.verifyWebhookSignature(rawBody, signature)) {
      // Log the payload (truncated - webhook bodies can be large) so a bad
      // RAZORPAY_WEBHOOK_SECRET or a spoofed request can actually be
      // diagnosed after the fact, instead of just seeing "400" in the
      // Razorpay dashboard with no way to tell which. Never log the
      // signature itself.
      this.logger.warn(
        `Razorpay webhook signature verification failed. Payload (truncated): ${rawBody.slice(0, 500)}`,
      );
      throw new BadRequestException('Invalid webhook signature');
    }

    const event = JSON.parse(rawBody) as {
      event: string;
      payload: {
        subscription?: { entity: { id: string; status: string } };
        payment?: { entity: { id: string; order_id?: string; amount: number } };
      };
    };

    const razorpaySubscriptionId = event.payload.subscription?.entity.id;
    if (!razorpaySubscriptionId) {
      // Not a subscription-related event we care about (e.g. a one-off
      // payment webhook) - acknowledge and ignore.
      return { received: true };
    }

    const subscription = await this.prisma.subscription.findUnique({
      where: { razorpaySubscriptionId },
    });
    if (!subscription) {
      this.logger.warn(
        `Webhook for unknown subscription ${razorpaySubscriptionId} (event: ${event.event})`,
      );
      return { received: true };
    }

    switch (event.event) {
      case 'subscription.authenticated':
      case 'subscription.activated':
        await this.prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'ACTIVE' },
        });
        break;

      case 'subscription.charged': {
        const payment = event.payload.payment?.entity;
        const result = await this.prisma.$transaction(async (tx) => {
          const chargeResult = await this.recordSuccessfulCharge(tx, {
            amount: subscription.amount,
            donorName: subscription.donorName,
            donorEmail: subscription.donorEmail,
            donorPhone: subscription.donorPhone,
            projectId: subscription.projectId,
            isMonthly: true,
            subscriptionId: subscription.id,
            gatewayPaymentId: payment?.id,
            gatewayOrderId: payment?.order_id,
            userId: subscription.userId,
          });
          await tx.subscription.update({
            where: { id: subscription.id },
            data: { status: 'ACTIVE' },
          });
          return chargeResult;
        });
        void this.notifications.notifyAdmins(
          'New monthly donation charged',
          `${subscription.donorName} was charged ₹${subscription.amount.toLocaleString('en-IN')} for their monthly pledge.`,
        );
        void this.notifications.notifyAdminsByEmail(
          'New monthly donation charged',
          this.buildDonationAlertHtml(
            subscription.donorName,
            subscription.amount,
            'Monthly pledge charge',
          ),
        );
        void this.sendDonorThankYouEmail({
          email: subscription.donorEmail,
          name: subscription.donorName,
          amount: subscription.amount,
          receiptNumber: result.receipt.receiptNumber,
          pdfPath: result.outputPath,
          projectName: result.projectTitle,
        });
        break;
      }

      case 'subscription.completed':
        await this.prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'COMPLETED' },
        });
        break;

      case 'subscription.cancelled':
        await this.prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'CANCELLED' },
        });
        break;

      case 'subscription.halted':
      case 'subscription.pending':
        await this.prisma.subscription.update({
          where: { id: subscription.id },
          data: { status: 'HALTED' },
        });
        break;

      default:
        this.logger.log(`Unhandled Razorpay webhook event: ${event.event}`);
    }

    return { received: true };
  }

  async getMyDonations(userId: string) {
    return this.prisma.donation.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { title: true, slug: true } },
        receipt: { select: { receiptNumber: true, pdfUrl: true } },
        subscription: { select: { id: true, status: true } },
      },
    });
  }

  async getAdminSubscriptions() {
    return this.prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      include: { project: { select: { title: true } } },
    });
  }

  async cancelSubscription(id: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id },
    });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }
    if (subscription.status === 'CANCELLED') {
      return subscription;
    }

    await this.razorpay.cancelSubscription(subscription.razorpaySubscriptionId);

    return this.prisma.subscription.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  async cancelMySubscription(id: string, userId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { id },
    });
    if (!subscription) {
      throw new NotFoundException('Subscription not found');
    }
    if (subscription.userId !== userId) {
      throw new ForbiddenException('You cannot cancel this subscription');
    }
    if (subscription.status === 'CANCELLED') {
      return subscription;
    }

    await this.razorpay.cancelSubscription(subscription.razorpaySubscriptionId);

    return this.prisma.subscription.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }

  async getReceiptStream(donationId: string, userId: string): Promise<string> {
    const donation = await this.prisma.donation.findUnique({
      where: { id: donationId },
      include: { receipt: true },
    });
    if (!donation) {
      throw new NotFoundException('Donation not found');
    }
    if (donation.userId !== userId) {
      throw new ForbiddenException('Access denied to this receipt');
    }
    if (!donation.receipt) {
      throw new NotFoundException('Receipt not generated for this donation');
    }

    const filePath = path.join(
      process.cwd(),
      'public',
      'receipts',
      `${donation.receipt.receiptNumber}.pdf`,
    );
    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Receipt PDF file not found on disk');
    }

    return filePath;
  }

  async getAdminDonations() {
    return this.prisma.donation.findMany({
      where: { status: 'SUCCESS' },
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { title: true } },
        receipt: { select: { receiptNumber: true } },
      },
    });
  }

  async exportDonationsToCsv(): Promise<string> {
    const donations = await this.prisma.donation.findMany({
      where: { status: 'SUCCESS' },
      include: { project: { select: { title: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const headers = [
      'Donation ID',
      'Donor Name',
      'Donor Email',
      'Donor Phone',
      'Amount (INR)',
      'Allocation',
      'Recurring',
      'Date',
    ];

    const rows = donations.map((d) => [
      d.id,
      `"${d.donorName.replace(/"/g, '""')}"`,
      d.donorEmail,
      d.donorPhone || '',
      d.amount,
      `"${(d.project?.title || 'General Pool').replace(/"/g, '""')}"`,
      d.isMonthly ? 'Yes' : 'No',
      d.createdAt.toISOString(),
    ]);

    return [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  }

  private async sendDonorThankYouEmail(input: {
    email: string;
    name: string;
    amount: number;
    receiptNumber: string;
    pdfPath: string;
    projectName: string | null;
  }) {
    const formattedAmount = `₹${input.amount.toLocaleString('en-IN')}`;
    const dateStr = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const projectRow = input.projectName
      ? `<tr>
          <td style="padding: 6px 0; color: #718096;">Allocation:</td>
          <td style="padding: 6px 0; font-weight: 600; text-align: right; color: #0E1729;">${input.projectName}</td>
        </tr>`
      : `<tr>
          <td style="padding: 6px 0; color: #718096;">Allocation:</td>
          <td style="padding: 6px 0; font-weight: 600; text-align: right; color: #0E1729;">General Fund</td>
        </tr>`;

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const portalUrl = `${frontendUrl}/account`;

    const html = `
<div style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f9fa; padding: 40px 20px; color: #333333;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e1e8ed; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);">
    <div style="background-color: #0E1729; padding: 32px; text-align: center;">
      <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-family: Georgia, serif; font-weight: 600; letter-spacing: 0.5px;">VBGS Charitable Trust</h1>
      <p style="color: #C5A880; margin: 8px 0 0 0; font-size: 12px; font-family: monospace; text-transform: uppercase; letter-spacing: 2px;">Receipt & Thank You</p>
    </div>
    
    <div style="padding: 40px 32px;">
      <h2 style="color: #0E1729; font-size: 20px; margin-top: 0; margin-bottom: 16px; font-family: Georgia, serif;">Dear ${input.name},</h2>
      <p style="font-size: 15px; line-height: 1.6; color: #4A5568; margin-bottom: 24px;">
        Thank you for your generous contribution to VBGS Charitable Trust. Your support directly funds our ground operations, providing essential education, healthcare, and nutrition to rural communities.
      </p>
      
      <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 24px; margin-bottom: 32px;">
        <h3 style="margin-top: 0; margin-bottom: 16px; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; color: #718096; font-weight: 700;">Donation Details</h3>
        
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #718096;">Receipt Number:</td>
            <td style="padding: 6px 0; font-family: monospace; font-weight: 600; text-align: right; color: #0E1729;">${input.receiptNumber}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #718096;">Amount:</td>
            <td style="padding: 6px 0; font-weight: 700; text-align: right; color: #10B981;">${formattedAmount}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #718096;">Date:</td>
            <td style="padding: 6px 0; text-align: right; color: #0E1729;">${dateStr}</td>
          </tr>
          ${projectRow}
        </table>
      </div>

      <div style="text-align: center; margin-bottom: 32px;">
        <a href="${portalUrl}" style="display: inline-block; background-color: #0E1729; color: #ffffff; padding: 14px 28px; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px; box-shadow: 0 4px 6px rgba(14, 23, 41, 0.15);">
          View in Donor Portal
        </a>
      </div>

      <p style="font-size: 13px; line-height: 1.5; color: #718096; text-align: center; margin-bottom: 0;">
        We have attached your official 80G tax-exemption receipt PDF to this email. You can also view your complete donation history and download all receipts at any time by logging into the portal using the link above.
      </p>
    </div>

    <div style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 24px 32px; text-align: center; font-size: 12px; color: #718096;">
      <p style="margin: 0 0 8px 0;">Reg. No. AP/2011/04521 · PAN: AAATV1234B · Section 80G Certified</p>
      <p style="margin: 0;">If you have any questions, please contact us at <a href="mailto:vbgssupport@gmail.com" style="color: #14B8A6; text-decoration: none;">vbgssupport@gmail.com</a>.</p>
    </div>
  </div>
</div>
`;

    try {
      await this.mailService.sendMail(
        input.email,
        'Payment Received - Thank You for Your Support',
        html,
        [
          {
            filename: `${input.receiptNumber}.pdf`,
            path: input.pdfPath,
          },
        ],
      );
      this.logger.log(`Successfully sent thank you email and receipt to donor ${input.email}`);
    } catch (err) {
      this.logger.error(`Failed to send thank you email to ${input.email}: ${err}`);
    }
  }
}
