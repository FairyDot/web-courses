import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Lesson } from '../generated/prisma/client.js';
import { LessonProgressService } from './lesson-progress.service.js';

@Injectable()
export class LessonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly progressService: LessonProgressService,
  ) {}

  async getLessonById(id: string, userId: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        lessonBlocks: {
          orderBy: { position: 'asc' },
        },
      },
    });
    if (!lesson) throw new NotFoundException('Урок не найден');

    const progressPercent = await this.progressService.calculateLessonProgress(
      userId,
      id,
    );
    return { lesson, progressPercent };
  }
}
