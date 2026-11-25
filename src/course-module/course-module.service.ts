import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Role } from '../generated/prisma/browser.js';

@Injectable()
export class CourseModuleService {
  constructor(private readonly prisma: PrismaService) {}
  async isAuthor(courseId: string, authorId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course) throw new NotFoundException('Курс не найден');
    if (authorId && course.authorId === authorId) return 1;
    return 0;
  }
  async isAdmin(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    return user?.role === 'ADMIN';
  }
  async create(
    createCourseModuleDto: CreateCourseModuleDto,
    userId: string,
    courseId: string,
  ) {
    const { name, position } = createCourseModuleDto;
    if (
      !(await this.isAuthor(courseId, userId)) &&
      !(await this.isAdmin(userId))
    )
      throw new ForbiddenException('Вы не являетесь автором этого курса');
    const courseModule = await this.prisma.module.create({
      data: { name, position, courseId },
    });
    if (!courseModule) {
      throw new BadRequestException('Ошибка при создании модуля');
    }
    return courseModule;
  }

  findAll(courseId: string) {
    return this.prisma.module.findMany({
      where: { courseId: courseId },
      orderBy: { position: 'asc' },
    });
  }

  async findOne(courseId: string, id: string) {
    const courseModule = await this.prisma.module.findUnique({ where: { id } });
    if (courseModule?.courseId != courseId)
      throw new NotFoundException('Неверный курс');
    if (!courseModule) throw new NotFoundException('Модуль не найден');
    return courseModule;
  }

  async update(
    id: string,
    updateCourseModuleDto: UpdateCourseModuleDto,
    userId: string,
    courseId: string,
  ) {
    const { name, position } = updateCourseModuleDto;
    const courseModule = await this.findOne(courseId, id);
    if (courseModule.courseId != courseId)
      throw new BadRequestException('Неверный курс');
    if (
      !(await this.isAuthor(courseId, userId)) &&
      !(await this.isAdmin(userId))
    ) {
      throw new ForbiddenException('Вы не являетесь автором курса');
    }
    return await this.prisma.module.update({
      where: { id },
      data: { name, position, courseId },
    });
  }

  async remove(id: string, userId: string, courseId: string) {
    const courseModule = await this.findOne(courseId, id);
    if (courseModule.courseId != courseId)
      throw new BadRequestException('Неверный курс');
    if (
      !(await this.isAuthor(courseId, userId)) &&
      !(await this.isAdmin(userId))
    ) {
      throw new ForbiddenException('Вы не являетесь автором курса');
    }
    return this.prisma.module.delete({ where: { id } });
  }
}
