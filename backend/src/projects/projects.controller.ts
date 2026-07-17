import {
  Controller,
  All,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  Req,
  HttpCode,
  HttpStatus,
  MethodNotAllowedException,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import type { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ProjectsService } from './projects.service';
import { SearchProjectDto } from './dto/search-project.dto';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminGuard } from '../auth/guards/admin.guard';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

@Controller()
export class ProjectsController {
  constructor(
    private readonly projectsService: ProjectsService,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  @All('projects/search')
  @HttpCode(HttpStatus.OK)
  async search(@Req() req: Request, @Body() dto: SearchProjectDto) {
    const method = req.method.toUpperCase();
    if (method !== 'QUERY' && method !== 'POST' && method !== 'GET') {
      throw new MethodNotAllowedException(
        `HTTP Method ${req.method} is not supported. Use QUERY or POST.`,
      );
    }
    return this.projectsService.searchProjects(dto);
  }

  @Get('admin/projects')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async getAdminProjects() {
    return this.projectsService.getAdminProjects();
  }

  @Post('admin/projects')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async createProject(@Body() dto: CreateProjectDto) {
    return this.projectsService.createProject(dto);
  }

  @Patch('admin/projects/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async updateProject(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.projectsService.updateProject(id, dto);
  }

  @Delete('admin/projects/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  async deleteProject(@Param('id') id: string) {
    return this.projectsService.deleteProject(id);
  }

  @Post('admin/projects/upload')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('SUPER_ADMIN', 'ADMIN')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
      fileFilter: (req, file, cb) => {
        if (
          file.mimetype.startsWith('image/') ||
          file.originalname.match(/\.(jpe?g|png)$/i)
        ) {
          cb(null, true);
        } else {
          cb(
            new BadRequestException('Only JPEG and PNG images are allowed'),
            false,
          );
        }
      },
    }),
  )
  async uploadProjectImage(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    const result = await this.cloudinaryService.uploadFile(
      file,
      'projects_media',
    );
    return {
      url: result.secure_url,
      filename: result.public_id,
    };
  }
}
