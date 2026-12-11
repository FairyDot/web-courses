import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { learnableCourse } from '../course/learner-access.js';
import { LearningService } from '../learning/learning.service.js';

@Injectable()
export class LessonProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly learning: LearningService,
  ) {}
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
        lesson: { moduleId, module: { courseId, course: learnableCourse(userId) } },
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
    const newAchievements = await this.learning.afterBlockCompleted(
      userId,
      blockId,
    );
    return { ...completion, newAchievements };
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
