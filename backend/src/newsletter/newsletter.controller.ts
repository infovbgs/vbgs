import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { NewsletterService } from './newsletter.service';
import { ComposeNewsletterDto } from './dto/compose-newsletter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller()
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Post('admin/newsletter/send-story')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async sendStory() {
    return this.newsletterService.sendMonthlyStory();
  }

  @Post('admin/newsletter/send-appeal')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async sendAppeal() {
    return this.newsletterService.sendProjectsAppeal();
  }

  // Admin-composed broadcast to every active subscriber - separate from the
  // automated monthly digest above, which sends published-story summaries.
  @Post('admin/newsletter/send')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async sendCustom(@Body() dto: ComposeNewsletterDto) {
    return this.newsletterService.sendCustomNewsletter(dto.subject, dto.body);
  }

  @Get('admin/subscribers')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getSubscribers() {
    return this.newsletterService.getSubscribers();
  }
}
