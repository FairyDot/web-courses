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
      select: { authorId: true, status: true },
    });
    if (!course) throw new NotFoundException('Курс не найден');

    const isAdmin = user.role === Role.ADMIN;
    const isAuthor = user.role === Role.AUTHOR && userId === course.authorId;

    if (!isAdmin && !isAuthor)
      throw new ForbiddenException('Вы не являетесь автором курса');
    return course;
  }

  async ensureRemovable(courseId: string, userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (user?.role === Role.ADMIN) return this.ensureAccess(courseId, userId);
    return this.ensureEditable(courseId, userId);
  }

  async ensureEditable(courseId: string, userId: string) {
    const course = await this.ensureAccess(courseId, userId);
    if (course.status !== 'DRAFT' && course.status !== 'CHANGES_REQUESTED') {
      throw new BadRequestException(
        'Изменять можно только черновик или курс на доработке',
      );
    }
  }
}
