import { Module } from '@nestjs/common';
import { DonationsService } from './donations.service';
import { DonationsController } from './donations.controller';
import { RazorpayService } from '../payments/razorpay.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { PdfService } from './pdf.service';

@Module({
  imports: [NotificationsModule],
  controllers: [DonationsController],
  providers: [DonationsService, RazorpayService, PdfService],
})
export class DonationsModule {}
