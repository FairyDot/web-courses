import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Lesson } from '../generated/prisma/client.js';

@Injectable()
export class LessonService {
  constructor(private readonly prisma: PrismaService) {}

  async getLessonById(id: string) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id },
      include: {
        lessonBlocks: {
          orderBy: { position: 'asc' },
        },
      },
    });
    if (!lesson) throw new NotFoundException('Урок не найден');
    return lesson;
  }
}
