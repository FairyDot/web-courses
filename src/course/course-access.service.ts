import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Role } from '../generated/prisma/enums.js';

@Injectable()
export class CourseAccessService {
  constructor(private readonly prisma: PrismaService) {}
  async ensureAccess(courseId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { authorId: true },
    });
    if (!course) throw new NotFoundException('Курс не найден');

    const isAdmin = user.role === Role.ADMIN;
    const isAuthor = user.role === Role.AUTHOR && userId === course.authorId;

    if (!isAdmin && !isAuthor)
      throw new ForbiddenException('Вы не являетесь автором курса');
  }
}
