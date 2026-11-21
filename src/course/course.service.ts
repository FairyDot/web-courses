import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

  async catalog() {
    const courses = await this.prisma.course.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        modules: { select: { _count: { select: { lessons: true } } } },
      },
    });
    return courses.map(({ id, name, modules }) => ({
      id,
      name,
      moduleCount: modules.length,
      lessonCount: modules.reduce(
        (sum, module) => sum + module._count.lessons,
        0,
      ),
    }));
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

  async update(id: string, updateCourseDto: UpdateCourseDto, userId: string) {
    const { name } = updateCourseDto;
    const course = await this.findOne(id);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (userId) {
      if (course.authorId != userId && user?.role != 'ADMIN') {
        throw new BadRequestException('Вы не являетесь автором курса');
      }
    }
    if (!course) throw new NotFoundException('Курс не найден');
    return this.prisma.course.update({ where: { id }, data: { name } });
  }

  async remove(id: string, userId: string) {
    const course = await this.findOne(id);
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (userId) {
      if (course.authorId != userId && user?.role != 'ADMIN') {
        throw new BadRequestException('Вы не являетесь автором курса');
      }
    }
    if (!course) throw new NotFoundException('Курс не найден');
    return this.prisma.course.delete({ where: { id } });
  }
}
