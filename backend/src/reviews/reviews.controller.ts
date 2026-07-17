import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Throttle } from '@nestjs/throttler';
import { ReviewsService } from './reviews.service';
import { CreateReviewDto, UpdateReviewStatusDto } from './dto/review.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

interface AuthUser {
  id: string;
  name: string;
  isAdmin: boolean;
}

@Controller()
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('reviews')
  @UseInterceptors(CacheInterceptor)
  async getApproved() {
    return this.reviewsService.findApproved();
  }

  @Post('reviews')
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  async submit(@CurrentUser() user: AuthUser, @Body() dto: CreateReviewDto) {
    if (user.isAdmin) {
      throw new ForbiddenException('Admin accounts cannot submit reviews');
    }
    return this.reviewsService.create(user.id, user.name, dto);
  }

  @Get('reviews/me')
  @UseGuards(JwtAuthGuard)
  async getMine(@CurrentUser() user: AuthUser) {
    if (user.isAdmin) {
      return null;
    }
    return this.reviewsService.findMine(user.id);
  }

  @Get('admin/reviews')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAllAdmin() {
    return this.reviewsService.findAllAdmin();
  }

  @Patch('admin/reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateReviewStatusDto,
  ) {
    return this.reviewsService.updateStatus(id, dto);
  }

  @Delete('admin/reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async remove(@Param('id') id: string) {
    return this.reviewsService.remove(id);
  }
}
