import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class LessonProgressService {
  constructor(private readonly prisma: PrismaService) {}
  async completeTextBlock(
    userId: string,
    lessonId: string,
    blockId: string,
    courseId: string,
    moduleId: string,
  ) {
    const block = await this.prisma.lessonBlock.findUnique({
      where: {
        id: blockId,
        lessonId,
        lesson: { moduleId, module: { courseId, course: { status: 'PUBLISHED' } } },
      },
    });
    if (!block) throw new NotFoundException('Блок урока не найден');
    if (block.lessonId != lessonId)
      throw new BadRequestException('Блок не принадлежит уроку');
    if (block.type != 'TEXT')
      throw new BadRequestException(
        'Этим действием можно завершить только текстовый блок',
      );
    const completion = await this.prisma.lessonBlockProgress.upsert({
      where: {
        userId_blockId: {
          userId,
          blockId,
        },
      },
      update: {},
      create: {
        userId,
        blockId,
      },
    });

    return completion;
  }
  async completeExerciseBlock(userId: string, lessonBlockId: string) {
    const block = await this.prisma.lessonBlock.findUnique({
      where: { id: lessonBlockId },
    });

    if (!block) {
      throw new NotFoundException('Блок этого задания не найден');
    }

    if (block.type !== 'EXERCISE') {
      throw new BadRequestException('Блок не является заданием');
    }

    return this.prisma.lessonBlockProgress.upsert({
      where: {
        userId_blockId: {
          userId,
          blockId: block.id,
        },
      },
      update: {},
      create: {
        userId,
        blockId: block.id,
      },
    });
  }
  async calculateLessonProgress(userId: string, lessonId: string) {
    const totalBlocks = await this.prisma.lessonBlock.count({
      where: { lessonId },
    });
    if (totalBlocks === 0) return 0;
    const passedBlocks = await this.prisma.lessonBlockProgress.count({
      where: { userId, lessonBlock: { lessonId } },
    });

    return Math.floor((passedBlocks / totalBlocks) * 100);
  }
}
