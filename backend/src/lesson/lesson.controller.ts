import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { LessonService } from './lesson.service.js';
import { LessonProgressService } from './lesson-progress.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';

@Authorization()
@Controller('course/:courseId/module/:moduleId/lesson')
export class LessonController {
  constructor(
    private readonly lessonService: LessonService,
    private readonly progressService: LessonProgressService,
  ) {}

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post()
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @CurrentUser('id') userId: string,
    @Body() createLessonDto: CreateLessonDto,
  ) {
    return this.lessonService.create(
      courseId,
      moduleId,
      createLessonDto,
      userId,
    );
  }

  @Get(':id')
  findOne(
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonService.getLessonById(courseId, id, userId, moduleId);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':id/editor')
  findOneEditor(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonService.getLessonByIdForEditor(
      courseId,
      id,
      userId,
      moduleId,
    );
  }
  @Get()
  findAll(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
  ) {
    return this.lessonService.findAll(courseId, moduleId);
  }
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id')
  update(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() updateLessonDto: UpdateLessonDto,
  ) {
    return this.lessonService.update(
      id,
      courseId,
      moduleId,
      updateLessonDto,
      userId,
    );
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Delete(':id')
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonService.delete(id, courseId, moduleId, userId);
  }
  @Post(':lessonId/lessonBlock/:lessonBlockId/complete')
  completeTextBlock(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('lessonBlockId', ParseUUIDPipe) lessonBlockId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.progressService.completeTextBlock(
      userId,
      lessonId,
      lessonBlockId,
      courseId,
      moduleId,
    );
  }
}
