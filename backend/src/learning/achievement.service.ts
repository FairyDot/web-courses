import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ActivityService } from './activity.service.js';
import type { Achievement } from '../generated/prisma/client.js';
import {
  DEFAULT_THRESHOLD,
  GLOBAL_TEMPLATES,
  MAX_COURSE_ACHIEVEMENTS,
  THRESHOLD_KINDS,
  courseTemplates,
  kindOrder,
} from './achievement.constants.js';
import { CreateAchievementDto } from './dto/create-achievement.dto.js';
import { UpdateAchievementDto } from './dto/update-achievement.dto.js';

export type EarnedAchievement = Pick<
  Achievement,
  'id' | 'kind' | 'title' | 'description' | 'icon' | 'courseId'
>;

const isOrphan = (a: Pick<Achievement, 'kind' | 'moduleId' | 'generated'>) =>
  a.generated && a.kind === 'MODULE_DONE' && !a.moduleId;

@Injectable()
export class AchievementService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ActivityService,
  ) {}

  async onModuleInit() {
    try {
      const existing = await this.prisma.achievement.findMany({
        where: { courseId: null },
        select: { kind: true, threshold: true },
      });
      const has = new Set(existing.map((a) => a.kind + ':' + a.threshold));
      const missing = GLOBAL_TEMPLATES.filter(
        (t) => !has.has(t.kind + ':' + t.threshold),
      );
      if (missing.length)
        await this.prisma.achievement.createMany({ data: missing });
      const bare = await this.prisma.course.findMany({
        where: { achievements: { none: { generated: true } } },
        select: { id: true },
      });
      for (const course of bare) await this.sync(course.id);
    } catch (error) {
      console.warn('Не удалось подготовить ачивки:', error);
    }
  }

  async sync(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        name: true,
        modules: {
          orderBy: { position: 'asc' },
          select: { id: true, name: true },
        },
        achievements: {
          where: { generated: true },
          select: {
            id: true,
            kind: true,
            moduleId: true,
            edited: true,
            archived: true,
            _count: { select: { users: true } },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Курс не найден');
    const key = (kind: string, moduleId: string | null) =>
      kind + ':' + (moduleId ?? '');
    const left = new Map(
      course.achievements.map((a) => [key(a.kind, a.moduleId), a]),
    );
    await this.prisma.$transaction(async (tx) => {
      for (const template of courseTemplates(course.name, course.modules)) {
        const k = key(template.kind, template.moduleId);
        const found = left.get(k);
        left.delete(k);
        if (!found) {
          await tx.achievement.create({ data: { ...template, courseId } });
        } else if (!found.edited) {
          await tx.achievement.update({
            where: { id: found.id },
            data: {
              title: template.title,
              description: template.description,
              icon: template.icon,
              threshold: template.threshold,
            },
          });
        }
      }
      for (const stale of left.values()) {
        if (stale.kind !== 'MODULE_DONE') continue;
        if (stale._count.users === 0)
          await tx.achievement.delete({ where: { id: stale.id } });
        else if (!stale.archived)
          await tx.achievement.update({
            where: { id: stale.id },
            data: { archived: true, moduleId: null },
          });
      }
    });
  }

  async listForCourse(courseId: string) {
    const rows = await this.prisma.achievement.findMany({
      where: { courseId },
      include: {
        module: { select: { position: true, name: true } },
        _count: { select: { users: true } },
      },
    });
    return rows
      .filter((a) => !isOrphan(a))
      .sort(
        (a, b) =>
          kindOrder(a.kind) - kindOrder(b.kind) ||
          (a.module?.position ?? 0) - (b.module?.position ?? 0) ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      )
      .map(({ _count, module, ...a }) => ({
        ...a,
        moduleName: module?.name ?? null,
        earnedCount: _count.users,
      }));
  }

  async create(courseId: string, dto: CreateAchievementDto) {
    const count = await this.prisma.achievement.count({ where: { courseId } });
    if (count >= MAX_COURSE_ACHIEVEMENTS)
      throw new BadRequestException(
        `У курса может быть не больше ${MAX_COURSE_ACHIEVEMENTS} ачивок`,
      );
    const threshold = THRESHOLD_KINDS.includes(dto.kind)
      ? (dto.threshold ?? DEFAULT_THRESHOLD[dto.kind] ?? 1)
      : null;
    if (dto.kind === 'LESSONS_DONE' && threshold !== null && threshold < 1)
      throw new BadRequestException('Число уроков — от 1');
    return this.prisma.achievement.create({
      data: {
        courseId,
        kind: dto.kind,
        title: dto.title,
        description: dto.description,
        icon: dto.icon,
        threshold,
        generated: false,
        edited: true,
      },
    });
  }

  private async findOwn(courseId: string, id: string) {
    const achievement = await this.prisma.achievement.findFirst({
      where: { id, courseId },
      include: { _count: { select: { users: true } } },
    });
    if (!achievement) throw new NotFoundException('Ачивка не найдена');
    return achievement;
  }

  async update(courseId: string, id: string, dto: UpdateAchievementDto) {
    const achievement = await this.findOwn(courseId, id);
    const usesThreshold = THRESHOLD_KINDS.includes(achievement.kind);
    if (dto.threshold !== undefined && !usesThreshold)
      throw new BadRequestException('У этой ачивки нет порога');
    if (
      achievement.kind === 'LESSONS_DONE' &&
      dto.threshold !== undefined &&
      dto.threshold < 1
    )
      throw new BadRequestException('Число уроков — от 1');
    const changesContent =
      dto.title !== undefined ||
      dto.description !== undefined ||
      dto.icon !== undefined ||
      dto.threshold !== undefined;
    return this.prisma.achievement.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        icon: dto.icon,
        threshold: dto.threshold,
        archived: dto.archived,
        edited: changesContent ? true : undefined,
      },
    });
  }

  async remove(courseId: string, id: string) {
    const achievement = await this.findOwn(courseId, id);
    if (achievement.generated || achievement._count.users > 0) {
      return this.prisma.achievement.update({
        where: { id },
        data: { archived: true },
      });
    }
    return this.prisma.achievement.delete({ where: { id } });
  }

  async evaluate(
    userId: string,
    courseId: string,
    lessonId?: string,
  ): Promise<EarnedAchievement[]> {
    const candidates = await this.prisma.achievement.findMany({
      where: {
        archived: false,
        OR: [{ courseId }, { courseId: null }],
        users: { none: { userId } },
      },
    });
    if (!candidates.length) return [];

    const blocks = await this.prisma.lessonBlock.findMany({
      where: { lesson: { module: { courseId } } },
      select: {
        type: true,
        lessonId: true,
        lesson: { select: { moduleId: true } },
        _count: { select: { lessonBlockProgress: { where: { userId } } } },
      },
    });
    const lessons = new Map<string, { total: number; done: number; exercises: number }>();
    const modules = new Map<string, { total: number; done: number }>();
    for (const block of blocks) {
      const done = block._count.lessonBlockProgress > 0 ? 1 : 0;
      const l = lessons.get(block.lessonId) ?? { total: 0, done: 0, exercises: 0 };
      l.total += 1;
      l.done += done;
      if (block.type === 'EXERCISE') l.exercises += 1;
      lessons.set(block.lessonId, l);
      const m = modules.get(block.lesson.moduleId) ?? { total: 0, done: 0 };
      m.total += 1;
      m.done += done;
      modules.set(block.lesson.moduleId, m);
    }
    const lessonsDone = [...lessons.values()].filter(
      (l) => l.total > 0 && l.done === l.total,
    ).length;
    const courseDone =
      blocks.length > 0 &&
      blocks.every((b) => b._count.lessonBlockProgress > 0);

    let failedInCourse: number | null = null;
    const courseMistakes = async () =>
      (failedInCourse ??= await this.prisma.attempt.count({
        where: {
          userId,
          status: 'FAILED',
          exercise: { lessonBlock: { lesson: { module: { courseId } } } },
        },
      }));

    let streak: number | null = null;
    const currentStreak = async () =>
      (streak ??= (await this.activity.streak(userId)).current);

    let coursesDone: number | null = null;
    const finishedCourses = async () =>
      (coursesDone ??= await this.prisma.enrollment.count({
        where: { userId, completedAt: { not: null } },
      }));

    const earned: EarnedAchievement[] = [];
    for (const a of candidates) {
      let ok = false;
      switch (a.kind) {
        case 'FIRST_LESSON':
          ok = lessonsDone >= 1;
          break;
        case 'LESSONS_DONE':
          ok = lessonsDone >= (a.threshold ?? 1);
          break;
        case 'MODULE_DONE': {
          const m = a.moduleId ? modules.get(a.moduleId) : undefined;
          ok = Boolean(m && m.total > 0 && m.done === m.total);
          break;
        }
        case 'COURSE_DONE':
          ok = courseDone;
          break;
        case 'NO_MISTAKES_LESSON': {
          const l = lessonId ? lessons.get(lessonId) : undefined;
          if (l && l.exercises > 0 && l.done === l.total) {
            const failed = await this.prisma.attempt.count({
              where: {
                userId,
                status: 'FAILED',
                exercise: { lessonBlock: { lessonId } },
              },
            });
            ok = failed === 0;
          }
          break;
        }
        case 'PERFECT_COURSE':
          ok = courseDone && (await courseMistakes()) <= (a.threshold ?? 0);
          break;
        case 'STREAK':
          ok = (await currentStreak()) >= (a.threshold ?? 1);
          break;
        case 'COURSES_DONE':
          ok = (await finishedCourses()) >= (a.threshold ?? 1);
          break;
      }
      if (ok)
        earned.push({
          id: a.id,
          kind: a.kind,
          title: a.title,
          description: a.description,
          icon: a.icon,
          courseId: a.courseId,
        });
    }
    if (!earned.length) return [];
    const created = await this.prisma.userAchievement.createMany({
      data: earned.map((a) => ({ userId, achievementId: a.id })),
      skipDuplicates: true,
    });
    return created.count ? earned : [];
  }

  async forUser(userId: string, courseIds: string[]) {
    const rows = await this.prisma.achievement.findMany({
      where: { OR: [{ courseId: null }, { courseId: { in: courseIds } }] },
      include: {
        course: { select: { id: true, name: true } },
        users: { where: { userId }, select: { earnedAt: true } },
      },
    });
    return rows
      .map(({ users, ...a }) => ({
        id: a.id,
        kind: a.kind,
        title: a.title,
        description: a.description,
        icon: a.icon,
        threshold: a.threshold,
        course: a.course,
        earnedAt: users[0]?.earnedAt ?? null,
        archived: a.archived,
        moduleId: a.moduleId,
        generated: a.generated,
      }))
      .filter((a) => a.earnedAt || (!a.archived && !isOrphan(a)))
      .sort(
        (a, b) =>
          Number(Boolean(b.earnedAt)) - Number(Boolean(a.earnedAt)) ||
          (b.earnedAt?.getTime() ?? 0) - (a.earnedAt?.getTime() ?? 0) ||
          kindOrder(a.kind) - kindOrder(b.kind),
      )
      .map(({ archived: _a, moduleId: _m, generated: _g, ...a }) => a);
  }
}
