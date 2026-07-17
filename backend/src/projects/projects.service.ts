import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SearchProjectDto } from './dto/search-project.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { Prisma } from '@prisma/client';
@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async searchProjects(dto: SearchProjectDto) {
    const rawProjects = await this.prisma.project.findMany({
      where: {
        status: 'ACTIVE',
      },
      include: {
        images: true,
      },
      orderBy: { collectedAmount: 'desc' },
    });

    const mapped = rawProjects.map((rawP) => {
      const p = rawP;
      const coverImage = p.images.find((img) => img.isCover)?.url || null;
      return {
        id: p.id,
        title: p.title,
        category: p.category,
        description: p.description,
        goal: p.goalAmount,
        collected: p.collectedAmount,
        location: p.location,
        supporters: p.supporters,
        coverImage,
        images: p.images.map((img) => img.url),
      };
    });

    return mapped.filter((p) => {
      const categoryMatch =
        !dto.category || dto.category === 'all' || p.category === dto.category;
      const minMatch = !dto.minGoal || p.goal >= dto.minGoal;
      const maxMatch = !dto.maxGoal || p.goal <= dto.maxGoal;
      return categoryMatch && minMatch && maxMatch;
    });
  }

  async getAdminProjects() {
    return this.prisma.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        images: true,
      },
    });
  }

  async createProject(dto: CreateProjectDto) {
    const slug = dto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const project = await this.prisma.project.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        goalAmount: dto.goalAmount,
        collectedAmount: dto.collectedAmount ?? 0,
        status: dto.status ?? 'ACTIVE',
        category: dto.category ?? 'education',
        location: dto.location ?? 'India',
        supporters: dto.supporters ?? 0,
      },
    });

    if (dto.imageUrls && dto.imageUrls.length > 0) {
      await this.prisma.projectImage.createMany({
        data: dto.imageUrls.map((url, index) => ({
          projectId: project.id,
          url,
          isCover: index === 0,
        })),
      });
    }

    return this.prisma.project.findUnique({
      where: { id: project.id },
      include: { images: true },
    });
  }

  async updateProject(id: string, dto: UpdateProjectDto) {
    const proj = await this.prisma.project.findUnique({
      where: { id },
    });
    if (!proj) {
      throw new NotFoundException(`Project with ID '${id}' not found`);
    }

    const { imageUrls, ...mainDto } = dto;

    const data: Prisma.ProjectUpdateInput = { ...mainDto };
    if (dto.title) {
      data.slug = dto.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }

    await this.prisma.project.update({
      where: { id },
      data,
    });

    if (imageUrls !== undefined) {
      await this.prisma.projectImage.deleteMany({
        where: { projectId: id },
      });

      if (imageUrls.length > 0) {
        await this.prisma.projectImage.createMany({
          data: imageUrls.map((url, index) => ({
            projectId: id,
            url,
            isCover: index === 0,
          })),
        });
      }
    }

    return this.prisma.project.findUnique({
      where: { id },
      include: { images: true },
    });
  }

  async deleteProject(id: string) {
    const proj = await this.prisma.project.findUnique({
      where: { id },
    });
    if (!proj) {
      throw new NotFoundException(`Project with ID '${id}' not found`);
    }

    return this.prisma.project.delete({
      where: { id },
    });
  }
}
