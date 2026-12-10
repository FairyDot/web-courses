import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivityService } from './activity.service.js';
import { AchievementService, EarnedAchievement } from './achievement.service.js';

@Injectable()
export class LearningService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
    private readonly achievements: AchievementService,
  ) {}

  async afterBlockCompleted(
    userId: string,
    blockId: string,
  ): Promise<EarnedAchievement[]> {
    const block = await this.prisma.lessonBlock.findUnique({
      where: { id: blockId },
      select: { lessonId: true, lesson: { select: { module: { select: { courseId: true } } } } },
    });
    if (!block) return [];
    const courseId = block.lesson.module.courseId;
    await this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      create: { userId, courseId },
      update: {},
    });
    await this.activity.record(userId);
    const inCourse = { lesson: { module: { courseId } } };
    const [total, done] = await Promise.all([
      this.prisma.lessonBlock.count({ where: inCourse }),
      this.prisma.lessonBlockProgress.count({
        where: { userId, lessonBlock: inCourse },
      }),
    ]);
    if (total > 0 && done >= total) {
      await this.prisma.enrollment.updateMany({
        where: { userId, courseId, completedAt: null },
        data: { completedAt: new Date() },
      });
    }
    return this.achievements.evaluate(userId, courseId, block.lessonId);
  }
}
