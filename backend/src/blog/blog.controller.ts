import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { BlogService } from './blog.service';
import { CreateBlogDto } from './dto/create-blog.dto';
import { UpdateBlogDto } from './dto/update-blog.dto';
import { GetBlogsQueryDto } from './dto/get-blogs-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@Controller()
export class BlogController {
  constructor(private readonly blogService: BlogService) {}

  @Get('blogs')
  @UseInterceptors(CacheInterceptor)
  async getBlogs(@Query() query: GetBlogsQueryDto) {
    return this.blogService.getBlogs(query.page, query.limit);
  }

  @Get('blogs/:slug')
  @UseInterceptors(CacheInterceptor)
  async getBlogBySlug(@Param('slug') slug: string) {
    return this.blogService.getBlogBySlug(slug);
  }

  @Get('admin/blogs')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminBlogs() {
    return this.blogService.getAdminBlogs();
  }

  @Post('admin/blogs')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async createBlog(
    @CurrentUser() user: { id: string },
    @Body() dto: CreateBlogDto,
  ) {
    return this.blogService.createBlog(user.id, dto);
  }

  @Patch('admin/blogs/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async updateBlog(@Param('id') id: string, @Body() dto: UpdateBlogDto) {
    return this.blogService.updateBlog(id, dto);
  }

  @Delete('admin/blogs/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async deleteBlog(@Param('id') id: string) {
    return this.blogService.deleteBlog(id);
  }
}
