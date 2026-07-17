import { Controller, Post, Get, Body, Query, UseGuards, BadRequestException, NotFoundException } from '@nestjs/common';
import { NewsletterService } from './newsletter.service';
import { ComposeNewsletterDto } from './dto/compose-newsletter.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller()
export class NewsletterController {
  constructor(private readonly newsletterService: NewsletterService) {}

  @Get('newsletter/status')
  async checkStatus(@Query('email') email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      throw new BadRequestException('Please enter a valid email address');
    }

    try {
      return await this.newsletterService.checkStatus(email);
    } catch (err) {
      throw new NotFoundException((err as Error).message);
    }
  }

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

  @Post('newsletter/unsubscribe')
  async unsubscribe(@Body('email') email: string) {
    if (!email) {
      throw new BadRequestException('Email is required');
    }
    try {
      return await this.newsletterService.unsubscribe(email);
    } catch (err) {
      throw new NotFoundException((err as Error).message);
    }
  }
}
