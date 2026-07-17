import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  Req,
  Res,
  Headers,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Throttle } from '@nestjs/throttler';
import { DonationsService } from './donations.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VerifyDonationDto } from './dto/verify-donation.dto';
import { SubscribeDonationDto } from './dto/subscribe-donation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

interface AuthUser {
  id: string;
  isAdmin: boolean;
}

@Controller()
export class DonationsController {
  constructor(private readonly donationsService: DonationsService) {}

  // Creates a Razorpay Order; the frontend opens Razorpay Checkout against
  // it, then calls /donate/verify with the result. No Donation row exists
  // until that payment is cryptographically verified. OptionalJwtAuthGuard
  // lets a logged-in donor's donation be attributed to their account
  // without requiring auth for guest donations.
  @Post('donate/order')
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async createOrder(@Body() dto: CreateOrderDto) {
    return this.donationsService.createOrder(dto);
  }

  @Post('donate/verify')
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async verify(
    @Body() dto: VerifyDonationDto,
    @CurrentUser() user: AuthUser | undefined,
  ) {
    const userId = user && !user.isAdmin ? user.id : undefined;
    return this.donationsService.verifyAndRecordDonation(dto, userId);
  }

  // Creates the Razorpay Plan + Subscription; the frontend then opens
  // Razorpay Checkout with the returned subscriptionId so the donor can
  // authorize the recurring mandate. No money moves and no Donation row is
  // created until Razorpay confirms via the webhook below.
  @Post('donate/subscribe')
  @UseGuards(OptionalJwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async subscribe(
    @Body() dto: SubscribeDonationDto,
    @CurrentUser() user: AuthUser | undefined,
  ) {
    const userId = user && !user.isAdmin ? user.id : undefined;
    return this.donationsService.subscribeMonthly(dto, userId);
  }

  @Get('me/donations')
  @UseGuards(JwtAuthGuard)
  async getMyDonations(@CurrentUser() user: AuthUser) {
    if (user.isAdmin) {
      return [];
    }
    return this.donationsService.getMyDonations(user.id);
  }

  // Called by Razorpay's servers, not the frontend - authenticated by HMAC
  // signature (RAZORPAY_WEBHOOK_SECRET), not a user JWT.
  @Post('donate/webhook/razorpay')
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature: string,
  ) {
    if (!req.rawBody) {
      throw new BadRequestException('Missing request body');
    }
    if (!signature) {
      throw new BadRequestException('Missing Razorpay signature header');
    }
    return this.donationsService.handleRazorpayWebhook(
      req.rawBody.toString('utf8'),
      signature,
    );
  }

  @Get('admin/subscriptions')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminSubscriptions() {
    return this.donationsService.getAdminSubscriptions();
  }

  @Patch('admin/subscriptions/:id/cancel')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async cancelSubscription(@Param('id') id: string) {
    return this.donationsService.cancelSubscription(id);
  }

  @Delete('me/subscriptions/:id')
  @UseGuards(JwtAuthGuard)
  async cancelMySubscription(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.donationsService.cancelMySubscription(id, user.id);
  }

  @Get('me/donations/:id/receipt')
  @UseGuards(JwtAuthGuard)
  async downloadReceipt(
    @Param('id') id: string,
    @CurrentUser() user: AuthUser,
    @Res() res: Response,
  ) {
    const filePath = await this.donationsService.getReceiptStream(id, user.id);
    res.download(filePath);
  }

  @Get('admin/donations')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminDonations() {
    return this.donationsService.getAdminDonations();
  }

  @Get('admin/donations/export')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async exportDonations(@Res() res: Response) {
    const csvContent = await this.donationsService.exportDonationsToCsv();
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename=vbgs_donations_export.csv',
    );
    res.status(200).send(csvContent);
  }
}
