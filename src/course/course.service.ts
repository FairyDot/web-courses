import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CourseService {
  constructor(private readonly prisma: PrismaService) {}
  async create(createCourseDto: CreateCourseDto, userId: string) {
    const { name } = createCourseDto;
    const course = await this.prisma.course.create({
      data: { name, authorId: userId },
    });
    return course;
  }

  async findAll() {
    return await this.prisma.course.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        modules: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
              select: { id: true, name: true, position: true },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Курс не найден');
    return course;
  }

  async update(id: string, updateCourseDto: UpdateCourseDto) {
    const { name } = updateCourseDto;
    const course = await this.findOne(id);
    if (!course) throw new NotFoundException('Курс не найден');
    return this.prisma.course.update({ where: { id }, data: { name } });
  }

  async remove(id: string) {
    const course = await this.findOne(id);
    if (!course) throw new NotFoundException('Курс не найден');
    return this.prisma.course.delete({ where: { id } });
  }
}
