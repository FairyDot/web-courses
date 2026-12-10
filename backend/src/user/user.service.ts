import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { learnableCourse } from '../course/learner-access.js';
import { ActivityService } from '../learning/activity.service.js';
import { AchievementService } from '../learning/achievement.service.js';
import { UpdateMeDto } from './dto/update-me.dto.js';

const lessonBlocksFor = (userId: string) =>
  ({
    select: {
      id: true,
      _count: { select: { lessonBlockProgress: { where: { userId } } } },
    },
  }) as const;

@Injectable()
export class UserService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
    private readonly achievements: AchievementService,
  ) {}

  async progress(userId: string) {
    const courses = await this.prisma.course.findMany({
      where: learnableCourse(userId),
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        status: true,
        modules: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            name: true,
            lessons: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                name: true,
                lessonBlocks: lessonBlocksFor(userId),
              },
            },
          },
        },
      },
    });
    return courses.map(({ status, ...course }) => ({
      ...course,
      inRevision: status !== 'PUBLISHED',
      modules: course.modules.map((module) => ({
        ...module,
        lessons: module.lessons.map(({ lessonBlocks, ...lesson }) => ({
          ...lesson,
          total: lessonBlocks.length,
          completedIds: lessonBlocks
            .filter((block) => block._count.lessonBlockProgress > 0)
            .map((block) => block.id),
        })),
      })),
    }));
  }

  async profile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');

    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId },
      orderBy: { startedAt: 'desc' },
      select: {
        startedAt: true,
        completedAt: true,
        course: {
          select: {
            id: true,
            name: true,
            status: true,
            publishedAt: true,
            modules: {
              select: {
                lessons: {
                  select: { lessonBlocks: lessonBlocksFor(userId) },
                },
              },
            },
          },
        },
      },
    });

    let blocksDone = 0;
    let lessonsDone = 0;
    const courses = enrollments.map(({ course, startedAt, completedAt }) => {
      const lessons = course.modules.flatMap((m) => m.lessons);
      let total = 0;
      let done = 0;
      let finishedLessons = 0;
      for (const lesson of lessons) {
        const passed = lesson.lessonBlocks.filter(
          (b) => b._count.lessonBlockProgress > 0,
        ).length;
        total += lesson.lessonBlocks.length;
        done += passed;
        if (lesson.lessonBlocks.length && passed === lesson.lessonBlocks.length)
          finishedLessons += 1;
      }
      blocksDone += done;
      lessonsDone += finishedLessons;
      return {
        id: course.id,
        name: course.name,
        available: course.status === 'PUBLISHED' || course.publishedAt !== null,
        inRevision: course.status !== 'PUBLISHED' && course.publishedAt !== null,
        lessonsTotal: lessons.length,
        lessonsDone: finishedLessons,
        percent: total ? Math.round((done / total) * 100) : 0,
        startedAt,
        completedAt,
      };
    });

    const [streak, weakTags, achievements, attempts] = await Promise.all([
      this.activity.streak(userId),
      this.prisma.tagStat.findMany({
        where: { userId, mistakes: { gt: 0 } },
        orderBy: [{ mistakes: 'desc' }, { dueAt: 'asc' }],
        take: 5,
        select: { mistakes: true, dueAt: true, tag: { select: { id: true, name: true } } },
      }),
      this.achievements.forUser(
        userId,
        enrollments.map((e) => e.course.id),
      ),
      this.prisma.attempt.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true },
      }),
    ]);
    const attemptCount = (status: string) =>
      attempts.find((a) => a.status === status)?._count._all ?? 0;

    return {
      user,
      stats: {
        coursesStarted: courses.length,
        coursesDone: courses.filter((c) => c.completedAt).length,
        lessonsDone,
        blocksDone,
        correctAnswers: attemptCount('PASSED'),
        mistakes: attemptCount('FAILED'),
        achievements: achievements.filter((a) => a.earnedAt).length,
      },
      streak,
      courses,
      weakTags: weakTags.map(({ tag, ...t }) => ({ ...tag, ...t })),
      achievements,
    };
  }

  async updateMe(userId: string, dto: UpdateMeDto) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { name: dto.name },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
  }

  async becomeAuthor(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');
    if (user.role !== 'USER')
      throw new BadRequestException('У тебя уже есть доступ к студии');
    return this.prisma.user.update({
      where: { id: userId },
      data: { role: 'AUTHOR' },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });
  }
}
