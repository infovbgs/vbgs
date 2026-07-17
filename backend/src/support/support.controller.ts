import {
  Controller,
  Post,
  Body,
  Get,
  Patch,
  Delete,
  Param,
  UseGuards,
} from '@nestjs/common';
import { SupportService } from './support.service';
import { ContactDto, SubscribeDto, ReplyContactDto } from './dto/support.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller()
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('contact')
  async contact(@Body() dto: ContactDto) {
    return this.supportService.saveContact(dto);
  }

  @Get('admin/contacts')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getContacts() {
    return this.supportService.getContacts();
  }

  @Patch('admin/contacts/:id/read')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async markContactRead(
    @Param('id') id: string,
    @Body('isRead') isRead: boolean,
  ) {
    return this.supportService.markContactRead(id, isRead);
  }

  @Delete('admin/contacts/:id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async deleteContact(@Param('id') id: string) {
    return this.supportService.deleteContact(id);
  }

  @Post('admin/contacts/:id/reply')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async replyToContact(@Param('id') id: string, @Body() dto: ReplyContactDto) {
    return this.supportService.replyToContact(id, dto.message);
  }

  @Post('subscribe')
  async subscribe(@Body() dto: SubscribeDto) {
    return this.supportService.saveSubscriber(dto);
  }
}
