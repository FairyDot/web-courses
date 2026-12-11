import { Prisma } from '../generated/prisma/client.js';
import { readinessContent, readinessIssues } from './course-readiness.js';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { CreateCourseDto } from './dto/create-course.dto.js';
import { UpdateCourseDto } from './dto/update-course.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseAccessService } from './course-access.service.js';
import { learnableCourse } from './learner-access.js';
import { AchievementService } from '../learning/achievement.service.js';
import { CreateAchievementDto } from '../learning/dto/create-achievement.dto.js';
import { UpdateAchievementDto } from '../learning/dto/update-achievement.dto.js';

import { CourseReviewService } from '../course-review/course-review.service.js';
import { courseReviewSelect } from '../course-review/course-review.content.js';

const courseContent = {
  modules: {
    orderBy: { position: 'asc' },
    include: {
      lessons: {
        orderBy: { position: 'asc' },
        include: {
          lessonBlocks: {
            orderBy: { position: 'asc' },
            include: {
              exercise: {
                include: {
                  exerciseOptions: { orderBy: { position: 'asc' } },
                },
              },
            },
          },
        },
      },
    },
  },
} as const;

@Injectable()
export class CourseService implements OnModuleInit {
  private readonly logger = new Logger(CourseService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
    private readonly achievements: AchievementService,
    private readonly courseReview: CourseReviewService,
  ) {}
  async create(createCourseDto: CreateCourseDto, userId: string) {
    const { name, description } = createCourseDto;
    const course = await this.prisma.course.create({
      data: { name, authorId: userId, description },
    });
    return course;
  }

  async catalog() {
    const courses = await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        description: true,
        user: { select: { name: true } },
        modules: { select: { _count: { select: { lessons: true } } } },
      },
    });
    return courses.map(({ id, name, description, user, modules }) => ({
      id,
      name,
      description,
      authorName: user?.name ?? null,
      moduleCount: modules.length,
      lessonCount: modules.reduce(
        (sum, module) => sum + module._count.lessons,
        0,
      ),
    }));
  }

  async findAll() {
    return await this.prisma.course.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: { name: 'asc' },
    });
  }

  async findOne(id: string, userId: string) {
    const course = await this.prisma.course.findFirst({
      where: { id, ...learnableCourse(userId) },
      include: {
        user: { select: { name: true } },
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
    const { user, ...rest } = course;
    return {
      ...rest,
      authorName: user?.name ?? null,
      inRevision: course.status !== 'PUBLISHED',
    };
  }

  async update(id: string, updateCourseDto: UpdateCourseDto, userId: string) {
    await this.accessService.ensureEditable(id, userId);
    const { name, description } = updateCourseDto;
    return this.prisma.course.update({
      where: { id },
      data: { name, description },
    });
  }

  async remove(id: string, userId: string) {
    await this.accessService.ensureRemovable(id, userId);
    return this.prisma.course.delete({ where: { id } });
  }

  async getMineCourses(userId: string) {
    const courses = await this.prisma.course.findMany({
      where: { authorId: userId },
      select: {
        id: true,
        name: true,
        status: true,
        publishedAt: true,
        updatedAt: true,
        _count: { select: { enrollments: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return courses;
  }

  async getCourseForEditor(courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: courseContent,
    });
    if (!course) throw new NotFoundException('Курс не найден');
    return { ...course, readinessIssues: readinessIssues(course) };
  }

  private async changeStatusAfterCheck(
    where: Prisma.CourseWhereUniqueInput,
    data: Prisma.CourseUpdateInput,
  ) {
    return this.prisma.$transaction(
      async (tx) => {
        const course = await tx.course.findUniqueOrThrow({
          where,
          include: readinessContent,
        });
        const issues = readinessIssues(course);
        if (issues.length) throw new BadRequestException(issues);
        return tx.course.update({ where, data });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  // Отправка на проверку: курс сразу уходит в PENDING_REVIEW, а нейросеть
  // проверяет его в фоне. Ждать её в запросе нельзя: проверка идёт минутами,
  // а nginx обрывает запрос через 60 секунд.
  async submitForReview(courseId: string, userId: string) {
    await this.accessService.ensureEditable(courseId, userId);
    await this.achievements.sync(courseId);
    const course = await this.changeStatusAfterCheck(
      { id: courseId, status: { in: ['DRAFT', 'CHANGES_REQUESTED'] } },
      {
        status: 'PENDING_REVIEW',
        submittedAt: new Date(),
        reviewComment: null,
        aiReport: Prisma.DbNull,
        aiReviewedAt: null,
      },
    );
    void this.runAiReview(courseId);
    return course;
  }

  // Пока курс в PENDING_REVIEW, ensureEditable запрещает любые правки,
  // поэтому нейросеть проверяет ровно то, что автор отправил.
  async runAiReview(courseId: string) {
    try {
      const course = await this.prisma.course.findUniqueOrThrow({
        where: { id: courseId },
        select: courseReviewSelect,
      });
      const report = await this.courseReview.reviewCourse(course);
      const critical = report.issues.filter(
        (issue) => issue.severity === 'critical',
      ).length;
      await this.prisma.course.updateMany({
        where: { id: courseId, status: 'PENDING_REVIEW' },
        data: report.isValid
          ? {
              status: 'PUBLISHED',
              publishedAt: new Date(),
              aiReport: report,
              aiReviewedAt: new Date(),
            }
          : {
              status: 'CHANGES_REQUESTED',
              reviewComment: `Нейросеть нашла критических замечаний: ${critical}. Исправьте их и отправьте курс снова.`,
              aiReport: report,
              aiReviewedAt: new Date(),
            },
      });
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : 'неизвестная ошибка';
      this.logger.error(`Проверка курса ${courseId} не завершилась: ${reason}`);
      // updateMany не падает, если курс успели удалить
      await this.prisma.course
        .updateMany({
          where: { id: courseId, status: 'PENDING_REVIEW' },
          data: {
            status: 'DRAFT',
            reviewComment: `Проверка не завершилась (${reason}). Отправьте курс ещё раз.`,
          },
        })
        .catch(() => undefined);
    }
  }

  // Если сервер перезапустился посреди проверки, курс застрянет в PENDING_REVIEW.
  // При старте запускаем для таких курсов проверку заново.
  // Ошибку только логируем: без базы сервер всё равно не сможет работать,
  // но падать из-за этой фоновой задачи при старте не должен.
  async onModuleInit() {
    try {
      const pending = await this.prisma.course.findMany({
        where: { status: 'PENDING_REVIEW' },
        select: { id: true },
      });
      for (const course of pending) void this.runAiReview(course.id);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.error(`Не удалось перезапустить проверки курсов: ${reason}`);
    }
  }

  async revise(courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: { status: true },
    });
    if (course?.status !== 'PUBLISHED')
      throw new BadRequestException('На доработку можно забрать только опубликованный курс');
    return this.prisma.course.update({
      where: { id: courseId, status: 'PUBLISHED' },
      data: { status: 'DRAFT', reviewComment: null },
    });
  }

  async getStats(courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    const inCourse = { lesson: { module: { courseId } } };

    const totalSteps = await this.prisma.lessonBlock.count({ where: inCourse });
    const enrollments = await this.prisma.enrollment.findMany({
      where: { courseId },
      orderBy: { startedAt: 'desc' },
      select: {
        startedAt: true,
        completedAt: true,
        user: { select: { id: true, name: true } },
      },
    });
    const progress = await this.prisma.lessonBlockProgress.groupBy({
      by: ['userId'],
      where: { lessonBlock: inCourse },
      _count: { _all: true },
      _max: { CompletedAt: true },
    });
    const failed = await this.prisma.attempt.groupBy({
      by: ['exerciseId'],
      where: { status: 'FAILED', exercise: { lessonBlock: inCourse } },
      _count: { _all: true },
      orderBy: { _count: { exerciseId: 'desc' } },
      take: 5,
    });
    const exercises = await this.prisma.exercise.findMany({
      where: { id: { in: failed.map((f) => f.exerciseId) } },
      select: { id: true, title: true },
    });

    const students = enrollments.map(({ user, startedAt, completedAt }) => {
      const row = progress.find((p) => p.userId === user.id);
      const doneSteps = row?._count._all ?? 0;
      return {
        id: user.id,
        name: user.name,
        startedAt,
        completedAt,
        doneSteps,
        percent: totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0,
        lastActivityAt: row?._max.CompletedAt ?? startedAt,
      };
    });

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    return {
      totalSteps,
      studentsCount: students.length,
      completedCount: students.filter((s) => s.completedAt).length,
      activeThisWeek: students.filter((s) => s.lastActivityAt >= weekAgo).length,
      averagePercent: students.length
        ? Math.round(
            students.reduce((sum, s) => sum + s.percent, 0) / students.length,
          )
        : 0,
      hardestExercises: failed.map((f) => ({
        id: f.exerciseId,
        title: exercises.find((e) => e.id === f.exerciseId)?.title ?? '',
        mistakes: f._count._all,
      })),
      students,
    };
  }

  async courseAchievements(courseId: string, userId: string) {
    const course = await this.accessService.ensureAccess(courseId, userId);
    if (course.status === 'DRAFT' || course.status === 'CHANGES_REQUESTED')
      await this.achievements.sync(courseId);
    return this.achievements.listForCourse(courseId);
  }

  async createAchievement(courseId: string, userId: string, dto: CreateAchievementDto) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.achievements.create(courseId, dto);
  }

  async updateAchievement(
    courseId: string,
    id: string,
    userId: string,
    dto: UpdateAchievementDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.achievements.update(courseId, id, dto);
  }

  async removeAchievement(courseId: string, id: string, userId: string) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.achievements.remove(courseId, id);
  }

  async getAllCourses() {
    return this.prisma.course.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        publishedAt: true,
        updatedAt: true,
        authorId: true,
        user: { select: { name: true } },
      },
    });
  }

  async unpublish(courseId: string) {
    return this.prisma.course.update({
      where: { id: courseId, status: 'PUBLISHED' },
      data: { status: 'DRAFT', reviewComment: null, publishedAt: null },
    });
  }
}
