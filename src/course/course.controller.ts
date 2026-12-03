import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  ParseUUIDPipe,
  Delete,
  UseGuards,
} from '@nestjs/common';
import { CourseService } from './course.service.js';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Authorization()
@Controller('course')
export class CourseController {
  constructor(private readonly courseService: CourseService) {}
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post()
  create(
    @Body() createCourseDto: CreateCourseDto,
    @Authorizate('id') userId: string,
  ) {
    return this.courseService.create(createCourseDto, userId);
  }

  @Roles(Role.AUTHOR, Role.ADMIN, Role.USER)
  @UseGuards(RolesGuard)
  @Get()
  findAll() {
    return this.courseService.findAll();
  }

  @Roles(Role.AUTHOR, Role.ADMIN, Role.USER)
  @UseGuards(RolesGuard)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.courseService.findOne(id);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateCourseDto: UpdateCourseDto,
    @Authorizate('id') userId: string,
  ) {
    return this.courseService.update(id, updateCourseDto, userId);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Delete(':id')
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @Authorizate('id') userId: string,
  ) {
    return this.courseService.remove(id, userId);
  }
}
