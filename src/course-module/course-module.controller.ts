import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { CourseModuleService } from './course-module.service.js';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Authorization()
@Controller('course/module')
export class CourseModuleController {
  constructor(private readonly courseModuleService: CourseModuleService) {}

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Post()
  create(
    @Body() createCourseModuleDto: CreateCourseModuleDto,
    @Authorizate('id') authorId: string,
  ) {
    return this.courseModuleService.create(createCourseModuleDto, authorId);
  }

  @Get()
  findAll() {
    return this.courseModuleService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.courseModuleService.findOne(id);
  }

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() updateCourseModuleDto: UpdateCourseModuleDto,
    @Authorizate('id') authorId: string,
  ) {
    return this.courseModuleService.update(id, updateCourseModuleDto, authorId);
  }

  @Roles(Role.ADMIN, Role.AUTHOR)
  @UseGuards(RolesGuard)
  @Delete(':id')
  remove(@Param('id') id: string, @Authorizate('id') authorId: string) {
    return this.courseModuleService.remove(id, authorId);
  }
}
