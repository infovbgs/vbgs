import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { GalleryService } from './gallery.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { FileInterceptor } from '@nestjs/platform-express';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Controller()
export class GalleryController {
  constructor(
    private readonly galleryService: GalleryService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @Get('gallery')
  @UseInterceptors(CacheInterceptor)
  async getGalleryItems() {
    return this.galleryService.getGalleryItems();
  }

  @Get('admin/gallery')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminGallery() {
    return this.galleryService.getAdminGallery();
  }

  @Post('admin/gallery')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async createGalleryItem(
    @Body()
    dto: {
      type: 'image' | 'video';
      url: string;
      title: string;
      categoryKey?: string;
    },
  ) {
    return this.galleryService.createGalleryItem(dto);
  }

  @Post('admin/gallery/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 15 * 1024 * 1024, // 15MB limit
      },
      fileFilter: (req, file, cb) => {
        if (
          file.mimetype.startsWith('image/') ||
          file.mimetype.startsWith('video/') ||
          file.originalname.match(/\.(jpe?g|png|gif|mp4|webm|mov)$/i)
        ) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException(
              'Only standard images and videos are allowed',
            ),
            false,
          );
        }
      },
    }),
  )
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const result = await this.cloudinaryService.uploadFile(
      file,
      'gallery_media',
    );
    return {
      url: result.secure_url,
      filename: result.public_id,
      originalname: file.originalname,
    };
  }

  @Delete('admin/gallery/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async deleteGalleryItem(
    @Param('id') id: string,
    @Query('type') type: 'image' | 'video',
  ) {
    return this.galleryService.deleteGalleryItem(id, type);
  }
}
