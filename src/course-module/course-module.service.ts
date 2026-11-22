import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CourseModuleService {
  constructor(private readonly prisma: PrismaService) {}
  async isAuthor(courseId: string, authorId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    return await (course?.authorId != authorId);
  }
  async create(createCourseModuleDto: CreateCourseModuleDto, authorId: string) {
    const { name, position, courseId } = createCourseModuleDto;
    if (!this.isAuthor(courseId, authorId))
      throw new BadRequestException('Вы не являетесь автором этого курса');
    const courseModule = await this.prisma.module.create({
      data: { name, position, courseId },
    });
    if (!courseModule) {
      throw new BadRequestException('Ошибка при создании модуля');
    }
  }

  findAll() {
    return this.prisma.module.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const courseModule = await this.prisma.module.findUnique({ where: { id } });
    if (!courseModule) throw new BadRequestException('Модуль не найден');
    return courseModule;
  }

  async update(
    id: string,
    updateCourseModuleDto: UpdateCourseModuleDto,
    authroId: string,
  ) {
    const { name, position, courseId } = updateCourseModuleDto;
    const courseModule = await this.findOne(id);
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!this.isAuthor(course?.authorId, authroId))
      throw new BadRequestException('Вы не являетесь автором этого курса');
    if (!courseModule) throw new BadRequestException('Модуль не найден');
    return await this.prisma.module.update({
      where: { id },
      data: { name, position, courseId },
    });
  }

  remove(id: string, authorId: string) {
    const courseModule = this.findOne(id);
    if (!courseModule) throw new BadRequestException('Модуля не существует');
    return this.prisma.module.delete({ where: { id } });
  }
}
