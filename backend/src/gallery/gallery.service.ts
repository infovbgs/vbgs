import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GalleryService {
  constructor(private readonly prisma: PrismaService) {}

  async getGalleryItems() {
    const images = await this.prisma.galleryItem.findMany({
      include: { category: true },
      orderBy: { createdAt: 'desc' },
    });

    const videos = await this.prisma.video.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return { images, videos };
  }

  async getAdminGallery() {
    return this.getGalleryItems();
  }

  async createGalleryItem(dto: {
    type: 'image' | 'video';
    url: string;
    title: string;
    categoryKey?: string;
  }) {
    if (dto.type === 'video') {
      let thumbnailUrl = '';
      try {
        const urlObj = new URL(dto.url);
        let videoId = '';
        if (urlObj.hostname === 'youtu.be') {
          videoId = urlObj.pathname.slice(1);
        } else {
          videoId = urlObj.searchParams.get('v') || '';
        }
        if (videoId) {
          thumbnailUrl = `https://img.youtube.com/vi/${videoId}/0.jpg`;
        }
      } catch {
        // ignore url parse error
      }

      return this.prisma.video.create({
        data: {
          title: dto.title,
          youtubeUrl: dto.url,
          thumbnailUrl: thumbnailUrl || null,
        },
      });
    } else {
      const categoryKey = (dto.categoryKey || 'general').toLowerCase().trim();
      let category = await this.prisma.galleryCategory.findUnique({
        where: { slug: categoryKey },
      });

      if (!category) {
        category = await this.prisma.galleryCategory.create({
          data: {
            name: categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1),
            slug: categoryKey,
          },
        });
      }

      return this.prisma.galleryItem.create({
        data: {
          url: dto.url,
          title: dto.title || '',
          categoryId: category.id,
        },
      });
    }
  }

  async deleteGalleryItem(id: string, type: 'image' | 'video') {
    if (type === 'video') {
      return this.prisma.video.delete({
        where: { id },
      });
    } else {
      return this.prisma.galleryItem.delete({
        where: { id },
      });
    }
  }
}
