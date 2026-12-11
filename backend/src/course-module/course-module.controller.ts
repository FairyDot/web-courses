import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { CourseModuleService } from './course-module.service.js';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Authorization()
@Controller('course/:courseId/module')
export class CourseModuleController {
  constructor(private readonly courseModuleService: CourseModuleService) {}

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Post()
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() createCourseModuleDto: CreateCourseModuleDto,
    @CurrentUser('id') authorId: string,
  ) {
    return this.courseModuleService.create(
      createCourseModuleDto,
      authorId,
      courseId,
    );
  }

  @Roles(Role.ADMIN, Role.AUTHOR, Role.USER)
  @UseGuards(RolesGuard)
  @Get()
  findAll(@Param('courseId', ParseUUIDPipe) courseId: string) {
    return this.courseModuleService.findAll(courseId);
  }

  @Roles(Role.ADMIN, Role.AUTHOR, Role.USER)
  @UseGuards(RolesGuard)
  @Get(':id')
  findOne(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.courseModuleService.findOne(courseId, id);
  }

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Patch(':id')
  update(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCourseModuleDto: UpdateCourseModuleDto,
    @CurrentUser('id') authorId: string,
  ) {
    return this.courseModuleService.update(
      id,
      updateCourseModuleDto,
      authorId,
      courseId,
    );
  }

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Delete(':id')
  remove(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') authorId: string,
  ) {
    return this.courseModuleService.remove(id, authorId, courseId);
  }
}
