import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AnyFilesInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { InjectRepository } from '@nestjs/typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { Repository } from 'typeorm';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { User } from '../../database/entities';
import { Role, TaskStatus } from '../../database/enums';
import {
  AssignEmployeeDto,
  BulkDeleteDocumentsDto,
  BulkDeleteImagesDto,
  BulkDeleteTasksDto,
  BulkDeleteVideosDto,
  CreateModificationDto,
  CreateTaskDto,
  EmployeeDescriptionDto,
  UpdateTaskDto,
  UpdateModificationStatusDto,
  UpdateTaskStatusDto,
  UploadMediaDto,
} from './dto/task.dto';
import {
  documentMulterOptions,
  excelMulterOptions,
  imageMulterOptions,
  videoMulterOptions,
} from './multer.config';
import { TasksService } from './tasks.service';

@Controller('tasks')
export class TasksController {
  constructor(
    private readonly tasksService: TasksService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  @Get()
  async getAll(
    @CurrentUser() user: JwtUserPayload,
    @Query('all') all?: string,
    @Query('limit') rawLimit?: string,
    @Query('page') rawPage?: string,
    @Query('status') rawStatus?: string,
    @Query('departmentId') departmentId?: string,
    @Query('departmentIds') rawDepartmentIds?: string | string[],
  ) {
    const isAll = all === 'true' || rawLimit === 'all';
    let page: number | undefined;
    let limit: number | undefined;

    if (!isAll && rawLimit !== undefined) {
      const parsedLimit = Number(rawLimit);
      if (!isNaN(parsedLimit) && parsedLimit > 0) {
        limit = Math.min(parsedLimit, 100000);
        page = Math.max(Number(rawPage) || 1, 1);
      }
    } else if (!isAll && rawPage !== undefined) {
      page = Math.max(Number(rawPage) || 1, 1);
      limit = 50;
    }

    let status: TaskStatus | undefined;
    if (rawStatus) {
      if (!Object.values(TaskStatus).includes(rawStatus as TaskStatus)) {
        throw new BadRequestException('Invalid task status');
      }
      status = rawStatus as TaskStatus;
    }

    let departmentIds: string[] | undefined;
    let assignedEmployeeId: string | undefined;

    if (user.role === Role.DEPARTMENT_HEAD) {
      const userWithLedDepts = await this.userRepo.findOne({
        where: { id: user.id },
        relations: { headedDepartments: true },
      });
      const ledIds = userWithLedDepts?.headedDepartments.map((d) => d.id) || [];
      departmentIds = ledIds.length > 0 ? ledIds : ['NO_DEPT_ASSIGNED'];
    } else if (user.role === Role.EMPLOYEE) {
      assignedEmployeeId = user.id;
    } else if (typeof rawDepartmentIds === 'string') {
      departmentIds = rawDepartmentIds.split(',').map((s) => s.trim()).filter(Boolean);
    } else if (Array.isArray(rawDepartmentIds)) {
      departmentIds = rawDepartmentIds.map((s) => String(s).trim()).filter(Boolean);
    }

    return this.tasksService.getAllTasks({
      page,
      limit,
      status,
      departmentId,
      departmentIds,
      assignedEmployeeId,
    });
  }

  @Post('import')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @UseInterceptors(FileInterceptor('file', excelMulterOptions))
  @HttpCode(HttpStatus.OK)
  async importTasks(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: JwtUserPayload,
  ) {
    if (!file) {
      throw new BadRequestException('No Excel file uploaded. Please upload a .xlsx file.');
    }
    const result = await this.tasksService.importTasksFromExcel(file.buffer, user);
    return { data: result };
  }

  @Post('bulk-delete')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @HttpCode(HttpStatus.OK)
  bulkDelete(@Body() dto: BulkDeleteTasksDto, @CurrentUser() user: JwtUserPayload) {
    return this.tasksService.deleteBulkTasks(dto.ids, user);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateTaskDto, @CurrentUser() user: JwtUserPayload) {
    const task = await this.tasksService.createTask(dto, user);
    return { data: task };
  }

  @Get(':id')
  async getById(@Param('id') id: string, @CurrentUser() user: JwtUserPayload) {
    const task = await this.tasksService.getTaskById(id, user);
    return { data: task };
  }

  @Patch(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  async updateTask(
    @Param('id') id: string,
    @Body() dto: UpdateTaskDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.updateTask(id, dto, user);
    return { data: task };
  }

  @Patch(':id/status')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateTaskStatusDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.updateTaskStatus(id, dto.status, user);
    return { data: task };
  }

  @Patch(':id/assign')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  async assignEmployee(
    @Param('id') id: string,
    @Body() dto: AssignEmployeeDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = Array.isArray(dto.employeeIds)
      ? await this.tasksService.assignEmployees(id, dto.employeeIds, user)
      : await this.tasksService.assignEmployee(id, dto.employeeId ?? null, user);
    return { data: task };
  }

  @Post(':id/modifications')
  @HttpCode(HttpStatus.CREATED)
  async addModification(
    @Param('id') id: string,
    @Body() dto: CreateModificationDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.addModification(id, dto, user);
    return { data: task };
  }

  @Patch(':id/modifications/:modId/status')
  async updateModificationStatus(
    @Param('id') id: string,
    @Param('modId') modId: string,
    @Body() dto: UpdateModificationStatusDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.updateModificationStatus(id, modId, dto.status, user);
    return { data: task };
  }

  @Post(':id/videos')
  @UseInterceptors(AnyFilesInterceptor(videoMulterOptions))
  @HttpCode(HttpStatus.CREATED)
  async uploadVideo(
    @Param('id') taskId: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: UploadMediaDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No video files uploaded. Please upload .mp4 or .mov video files.');
    }

    try {
      const task = await this.tasksService.assertCanAccessTask(taskId, user);
      const deptName = task.assignedDepartment?.name?.toLowerCase() || '';
      if (!deptName.includes('video')) {
        throw new ForbiddenException('Video uploads are only permitted for tasks in the Video Editing department.');
      }

      const createdVideos = await this.saveUploadedMedia('video', taskId, files, body, user.id);
      return {
        data: createdVideos.length === 1 ? createdVideos[0] : createdVideos,
        items: createdVideos,
        count: createdVideos.length,
      };
    } catch (err) {
      this.cleanupOrphanFiles(files);
      throw err;
    }
  }

  @Get(':id/videos')
  async getVideos(@Param('id') taskId: string, @CurrentUser() user: JwtUserPayload) {
    return { data: await this.tasksService.getMedia('video', taskId, user) };
  }

  @Post(':id/videos/bulk-delete')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @HttpCode(HttpStatus.OK)
  async bulkDeleteVideos(
    @Param('id') taskId: string,
    @Body() dto: BulkDeleteVideosDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const result = await this.tasksService.bulkDeleteMedia('video', taskId, dto.videoIds, Boolean(dto.all), user);
    return { message: 'Videos deleted successfully', data: result };
  }

  @Delete(':id/videos/:videoId')
  async deleteVideo(
    @Param('id') taskId: string,
    @Param('videoId') videoId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const video = await this.tasksService.deleteMedia('video', taskId, videoId, user);
    return { message: 'Video deleted successfully', data: video };
  }

  @Post(':id/images')
  @UseInterceptors(AnyFilesInterceptor(imageMulterOptions))
  @HttpCode(HttpStatus.CREATED)
  async uploadImage(
    @Param('id') taskId: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: UploadMediaDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('No image files uploaded. Please upload JPEG, PNG, or RAW files.');
    }

    try {
      const task = await this.tasksService.assertCanAccessTask(taskId, user);
      const deptName = task.assignedDepartment?.name?.toLowerCase() || '';
      if (!deptName.includes('graphic')) {
        throw new ForbiddenException('Image uploads are only permitted for tasks in the Graphic Designing department.');
      }

      const createdImages = await this.saveUploadedMedia('image', taskId, files, body, user.id);
      return {
        data: createdImages.length === 1 ? createdImages[0] : createdImages,
        items: createdImages,
        count: createdImages.length,
      };
    } catch (err) {
      this.cleanupOrphanFiles(files);
      throw err;
    }
  }

  @Get(':id/images')
  async getImages(@Param('id') taskId: string, @CurrentUser() user: JwtUserPayload) {
    return { data: await this.tasksService.getMedia('image', taskId, user) };
  }

  @Post(':id/images/bulk-delete')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @HttpCode(HttpStatus.OK)
  async bulkDeleteImages(
    @Param('id') taskId: string,
    @Body() dto: BulkDeleteImagesDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const result = await this.tasksService.bulkDeleteMedia('image', taskId, dto.imageIds, Boolean(dto.all), user);
    return { message: 'Images deleted successfully', data: result };
  }

  @Delete(':id/images/:imageId')
  async deleteImage(
    @Param('id') taskId: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const image = await this.tasksService.deleteMedia('image', taskId, imageId, user);
    return { message: 'Image deleted successfully', data: image };
  }

  @Post(':id/documents')
  @UseInterceptors(AnyFilesInterceptor(documentMulterOptions))
  @HttpCode(HttpStatus.CREATED)
  async uploadDocument(
    @Param('id') taskId: string,
    @UploadedFiles() files: Express.Multer.File[],
    @Body() body: UploadMediaDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException(
        'No document files uploaded. Please upload Word (.doc, .docx) or PowerPoint (.ppt, .pptx) files.',
      );
    }

    try {
      const task = await this.tasksService.assertCanAccessTask(taskId, user);
      const deptName = task.assignedDepartment?.name?.toLowerCase() || '';
      const isDocSupportedDept =
        deptName.includes('social') ||
        deptName.includes('socail') ||
        deptName.includes('seo') ||
        deptName.includes('develop') ||
        deptName.includes('content');

      if (!isDocSupportedDept) {
        throw new ForbiddenException(
          'Document uploads are only permitted for tasks in Social Media, SEO, Development, and Content Writing departments.',
        );
      }

      const createdDocs = await this.saveUploadedMedia('document', taskId, files, body, user.id);
      return {
        data: createdDocs.length === 1 ? createdDocs[0] : createdDocs,
        items: createdDocs,
        count: createdDocs.length,
      };
    } catch (err) {
      this.cleanupOrphanFiles(files);
      throw err;
    }
  }

  @Get(':id/documents')
  async getDocuments(@Param('id') taskId: string, @CurrentUser() user: JwtUserPayload) {
    return { data: await this.tasksService.getMedia('document', taskId, user) };
  }

  @Post(':id/documents/bulk-delete')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  @HttpCode(HttpStatus.OK)
  async bulkDeleteDocuments(
    @Param('id') taskId: string,
    @Body() dto: BulkDeleteDocumentsDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const result = await this.tasksService.bulkDeleteMedia(
      'document',
      taskId,
      dto.documentIds,
      Boolean(dto.all),
      user,
    );
    return { message: 'Documents deleted successfully', data: result };
  }

  @Delete(':id/documents/:documentId')
  async deleteDocument(
    @Param('id') taskId: string,
    @Param('documentId') documentId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const document = await this.tasksService.deleteMedia('document', taskId, documentId, user);
    return { message: 'Document deleted successfully', data: document };
  }

  @Post(':id/employee-descriptions')
  @HttpCode(HttpStatus.CREATED)
  async addEmployeeDescription(
    @Param('id') taskId: string,
    @Body() dto: EmployeeDescriptionDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.addEmployeeDescription(taskId, user, dto.content);
    return { data: task };
  }

  @Patch(':id/employee-descriptions/:descId')
  async updateEmployeeDescription(
    @Param('id') taskId: string,
    @Param('descId') descId: string,
    @Body() dto: EmployeeDescriptionDto,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.updateEmployeeDescription(taskId, descId, user, dto.content);
    return { data: task };
  }

  @Delete(':id/employee-descriptions/:descId')
  async deleteEmployeeDescription(
    @Param('id') taskId: string,
    @Param('descId') descId: string,
    @CurrentUser() user: JwtUserPayload,
  ) {
    const task = await this.tasksService.deleteEmployeeDescription(taskId, descId, user);
    return { data: task };
  }

  @Delete(':id')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.DEPARTMENT_HEAD)
  delete(@Param('id') id: string, @CurrentUser() user: JwtUserPayload) {
    return this.tasksService.deleteTask(id, user);
  }

  private cleanupOrphanFiles(files: Express.Multer.File[]) {
    for (const file of files) {
      try {
        if (file.path && fs.existsSync(file.path)) {
          fs.unlinkSync(file.path);
        }
      } catch {
        // Ignore cleanup errors
      }
    }
  }

  private async saveUploadedMedia(
    kind: 'video' | 'image' | 'document',
    taskId: string,
    files: Express.Multer.File[],
    body: { title?: string; notes?: string },
    userId: string,
  ) {
    const titleInput = body.title ? String(body.title).trim() : undefined;
    const notes = body.notes ? String(body.notes).trim() : undefined;
    const folder = kind === 'video' ? 'videos' : kind === 'image' ? 'images' : 'documents';

    const created = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const ext = path.extname(file.originalname).toLowerCase();
      let docType: string | undefined;
      if (kind === 'document') {
        docType = ['.ppt', '.pptx', '.pps', '.ppsx', '.pot', '.potx'].includes(ext) ? 'PPT' : 'WORD';
      }

      const itemTitle =
        files.length === 1 && titleInput ? titleInput : titleInput ? `${titleInput} (${i + 1})` : undefined;

      const record = await this.tasksService.addMedia(kind, taskId, {
        uploadedById: userId,
        fileName: file.originalname,
        fileUrl: `/uploads/${folder}/${file.filename}`,
        fileSize: file.size,
        mimeType: file.mimetype,
        docType,
        title: itemTitle,
        notes,
      });
      created.push(record);
    }
    return created;
  }
}
