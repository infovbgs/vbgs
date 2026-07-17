import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) { }

  @Get()
  @UseInterceptors(CacheInterceptor)
  async getStats() {
    return this.statsService.getHomepageStats();
  }

  @Get('admin/settings')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getSettings() {
    return this.statsService.getSettings();
  }

  @Patch('admin/settings/:key')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async updateSetting(@Param('key') key: string, @Body('value') value: string) {
    return this.statsService.updateSetting(key, value);
  }
}
