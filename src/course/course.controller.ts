import { RequestChangesDto } from './dto/request-changes.dto.js';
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

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get('mine')
  getMineCourses(@Authorizate('id') userId: string) {
    return this.courseService.getMineCourses(userId);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get('all')
  getAllCourses() {
    return this.courseService.getAllCourses();
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post(':id/unpublish')
  unpublish(@Param('id', ParseUUIDPipe) id: string) {
    return this.courseService.unpublish(id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get('reviews')
  getReviewsList() {
    return this.courseService.getReviewsList();
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get('reviews/:id')
  getReview(@Param('id', ParseUUIDPipe) id: string) {
    return this.courseService.getReview(id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post('reviews/:id/approve')
  approveCourse(@Param('id', ParseUUIDPipe) id: string) {
    return this.courseService.approveCourse(id);
  }

  @Roles(Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post('reviews/:id/request-changes')
  requestChanges(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestChangesDto,
  ) {
    return this.courseService.requestChanges(id, dto.reviewComment);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':id/editor')
  getCourseForEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Authorizate('id') userId: string,
  ) {
    return this.courseService.getCourseForEditor(id, userId);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post(':id/submit-for-review')
  submitForReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Authorizate('id') userId: string,
  ) {
    return this.courseService.submitForReview(id, userId);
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
