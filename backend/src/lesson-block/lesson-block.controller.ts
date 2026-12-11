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
import { Roles } from '../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Role } from '../generated/prisma/enums.js';
import { LessonBlockService } from './lesson-block.service.js';
import { CreateLessonBlockDto } from './dto/create-lesson-block.dto.js';
import { UpdateLessonBlockDto } from './dto/update-lesson-block.dto.js';

@Authorization()
@Controller('course/:courseId/module/:moduleId/lesson/:lessonId/lessonBlock')
export class LessonBlockController {
  constructor(private readonly lessonBlockService: LessonBlockService) {}

  @Post()
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateLessonBlockDto,
  ) {
    return this.lessonBlockService.create(
      courseId,
      moduleId,
      lessonId,
      userId,
      dto,
    );
  }

  @Get()
  findAll(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonBlockService.findAll(
      courseId,
      moduleId,
      lessonId,
      userId,
    );
  }

  @Get(':id')
  findOne(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonBlockService.findOne(
      courseId,
      moduleId,
      lessonId,
      id,
      userId,
    );
  }

  @Patch(':id')
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  update(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateLessonBlockDto,
  ) {
    return this.lessonBlockService.update(
      courseId,
      moduleId,
      lessonId,
      id,
      userId,
      dto,
    );
  }

  @Delete(':id')
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  delete(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.lessonBlockService.delete(
      courseId,
      moduleId,
      lessonId,
      id,
      userId,
    );
  }
}
