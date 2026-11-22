import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateCourseModuleDto } from './dto/create-course-module.dto.js';
import { UpdateCourseModuleDto } from './dto/update-course-module.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CourseModuleService {
  constructor(private readonly prisma: PrismaService) {}
  async create(createCourseModuleDto: CreateCourseModuleDto) {
    const { name, position, courseId } = createCourseModuleDto;
    const courseModule = await this.prisma.module.create({
      data: { name, position, courseId },
    });
    if (!courseModule) {
      throw new BadRequestException('Ошибка при создании модуля');
    }
    return courseModule;
  }

  findAll() {
    return this.prisma.module.findMany({ orderBy: { name: 'asc' } });
  }

  findOne(id: string) {
    const courseModule = this.prisma.module.findUnique({ where: { id } });
    if (!courseModule) throw new BadRequestException('Модуль не найден');
    return courseModule;
  }

  update(id: string, updateCourseModuleDto: UpdateCourseModuleDto) {
    const { name, position, courseId } = updateCourseModuleDto;
    const courseModule = this.findOne(id);
    if (!courseModule) throw new BadRequestException('Модуль не найден');
    return this.prisma.module.update({
      where: { id },
      data: { name, position, courseId },
    });
  }

  remove(id: string) {
    const courseModule = this.findOne(id);
    if (!courseModule) throw new BadRequestException('Модуля не существует');
    return this.prisma.module.delete({ where: { id } });
  }
}
