import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class BlogService {
  constructor(private readonly prisma: PrismaService) {}

  async getBlogs(page = 1, limit = 9) {
    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.blog.findMany({
        where: { published: true },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          coverImage: true,
          published: true,
          createdAt: true,
          updatedAt: true,
          category: {
            select: {
              id: true,
              name: true,
              slug: true,
            },
          },
          author: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.blog.count({ where: { published: true } }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      hasMore: skip + items.length < total,
    };
  }

  async getBlogBySlug(slug: string) {
    const blog = await this.prisma.blog.findUnique({
      where: { slug },
      include: { category: true, author: true },
    });
    if (!blog) {
      throw new NotFoundException(`Story with slug '${slug}' not found`);
    }
    return blog;
  }

  async getAdminBlogs() {
    return this.prisma.blog.findMany({
      include: { category: true, author: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createBlog(
    authorId: string,
    dto: {
      title: string;
      slug: string;
      content: string;
      excerpt?: string;
      coverImage?: string;
      published?: boolean;
      categoryKey: string;
    },
  ) {
    const slug =
      dto.slug ||
      dto.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    const categoryKey = dto.categoryKey.toLowerCase().trim();

    // Find or create category
    let category = await this.prisma.blogCategory.findUnique({
      where: { slug: categoryKey },
    });

    if (!category) {
      category = await this.prisma.blogCategory.create({
        data: {
          name: categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1),
          slug: categoryKey,
        },
      });
    }

    return this.prisma.blog.create({
      data: {
        title: dto.title,
        slug,
        content: dto.content,
        excerpt: dto.excerpt || '',
        coverImage: dto.coverImage || '',
        published: dto.published ?? false,
        categoryId: category.id,
        authorId,
      },
    });
  }

  async updateBlog(
    id: string,
    dto: {
      title?: string;
      slug?: string;
      content?: string;
      excerpt?: string;
      coverImage?: string;
      published?: boolean;
      categoryKey?: string;
    },
  ) {
    const data: Prisma.BlogUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.slug !== undefined) data.slug = dto.slug;
    if (dto.content !== undefined) data.content = dto.content;
    if (dto.excerpt !== undefined) data.excerpt = dto.excerpt;
    if (dto.coverImage !== undefined) data.coverImage = dto.coverImage;
    if (dto.published !== undefined) data.published = dto.published;

    if (dto.categoryKey) {
      const categoryKey = dto.categoryKey.toLowerCase().trim();
      let category = await this.prisma.blogCategory.findUnique({
        where: { slug: categoryKey },
      });
      if (!category) {
        category = await this.prisma.blogCategory.create({
          data: {
            name: categoryKey.charAt(0).toUpperCase() + categoryKey.slice(1),
            slug: categoryKey,
          },
        });
      }
      data.category = { connect: { id: category.id } };
    }

    return this.prisma.blog.update({
      where: { id },
      data,
    });
  }

  async deleteBlog(id: string) {
    return this.prisma.blog.delete({
      where: { id },
    });
  }
}
