import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseAccessService } from '../course/course-access.service.js';

@Injectable()
export class CourseModuleService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
  ) {}
  async create(
    createCourseModuleDto: CreateCourseModuleDto,
    userId: string,
    courseId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    const { name, position } = createCourseModuleDto;
    const courseModule = await this.prisma.module.create({
      data: { name, position, course: { connect: { id: courseId } } },
    });
    return courseModule;
  }

  async findAll(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId, status: 'PUBLISHED' },
    });
    if (!course) throw new NotFoundException('Курс не найден');
    return this.prisma.module.findMany({
      where: { courseId: courseId },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(courseId: string, id: string) {
    return await this.prisma.module.findUniqueOrThrow({
      where: { id, courseId, course: { status: 'PUBLISHED' } },
    });
  }

  async update(
    id: string,
    updateCourseModuleDto: UpdateCourseModuleDto,
    userId: string,
    courseId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    const { name, position } = updateCourseModuleDto;
    return await this.prisma.module.update({
      where: { id, courseId },
      data: { name, position },
    });
  }

  async remove(id: string, userId: string, courseId: string) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.module.delete({ where: { id, courseId } });
  }
}
