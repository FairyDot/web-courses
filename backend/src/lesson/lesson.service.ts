import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { LessonProgressService } from './lesson-progress.service.js';
import { CreateLessonDto } from './dto/create-lesson.dto.js';
import { UpdateLessonDto } from './dto/update-lesson.dto.js';
import { CourseAccessService } from '../course/course-access.service.js';
import { learnableCourse } from '../course/learner-access.js';
import { HINT_AFTER_FAILS } from '../learning/hint.js';

@Injectable()
export class LessonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly progressService: LessonProgressService,
    private readonly accessService: CourseAccessService,
  ) {}
  async getLessonById(
    courseId: string,
    id: string,
    userId: string,
    moduleId: string,
  ) {
    const lesson = await this.prisma.lesson.findUnique({
      where: { id, moduleId, module: { courseId, course: learnableCourse(userId) } },
      select: {
        id: true,
        name: true,
        position: true,
        description: true,
        moduleId: true,
        lessonBlocks: {
          select: {
            id: true,
            type: true,
            content: true,
            position: true,
            lessonBlockProgress: { where: { userId }, select: { id: true } },
            exercise: {
              select: {
                id: true,
                title: true,
                description: true,
                type: true,
                hint: true,
                exerciseOptions: {
                  select: { id: true, option: true, position: true },
                  orderBy: { position: 'asc' },
                },
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
    });
    if (!lesson) throw new NotFoundException('Урок не найден');
    const progressPercent = await this.progressService.calculateLessonProgress(
      userId,
      id,
    );
    const exerciseIds = lesson.lessonBlocks.flatMap((b) =>
      b.exercise ? [b.exercise.id] : [],
    );
    const failed = exerciseIds.length
      ? await this.prisma.attempt.groupBy({
          by: ['exerciseId'],
          where: { userId, status: 'FAILED', exerciseId: { in: exerciseIds } },
          _count: { _all: true },
        })
      : [];
    const fails = new Map(failed.map((f) => [f.exerciseId, f._count._all]));
    return {
      lesson: {
        ...lesson,
        lessonBlocks: lesson.lessonBlocks.map(
          ({ lessonBlockProgress, exercise, ...block }) => {
            const isCompleted = lessonBlockProgress.length > 0;
            if (!exercise) return { ...block, exercise, isCompleted };
            const { hint, ...rest } = exercise;
            const failedAttempts = fails.get(exercise.id) ?? 0;
            const showHint = isCompleted || failedAttempts >= HINT_AFTER_FAILS;
            return {
              ...block,
              isCompleted,
              exercise: {
                ...rest,
                failedAttempts,
                hasHint: Boolean(hint),
                hint: showHint ? hint : null,
              },
            };
          },
        ),
      },
      progressPercent,
    };
  }
  async getLessonByIdForEditor(
    courseId: string,
    id: string,
    userId: string,
    moduleId: string,
  ) {
    await this.accessService.ensureAccess(courseId, userId);
    const lesson = await this.prisma.lesson.findUnique({
      where: { id, moduleId, module: { courseId } },
      include: {
        lessonBlocks: {
          orderBy: { position: 'asc' },
          include: {
            exercise: {
              include: { exerciseOptions: { orderBy: { position: 'asc' } } },
            },
          },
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
  async create(
    courseId: string,
    moduleId: string,
    createLessonDto: CreateLessonDto,
    userId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    const { name, description, position } = createLessonDto;
    const course = await this.prisma.module.findUnique({
      where: { id: moduleId, course: { id: courseId } },
    });
    if (!course) throw new NotFoundException('Модуль не найден');
    const lesson = await this.prisma.lesson.create({
      data: { name, description, position, moduleId: moduleId },
    });
    return lesson;
  }
  async update(
    id: string,
    courseId: string,
    moduleId: string,
    updateLessonDto: UpdateLessonDto,
    userId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    const { name, description, position } = updateLessonDto;
    return await this.prisma.lesson.update({
      where: { id, module: { id: moduleId, course: { id: courseId } } },
      data: { name, description, position },
    });
  }

  async findAll(courseId: string, moduleId: string) {
    const courseModule = await this.prisma.module.findFirst({
      where: { id: moduleId, courseId, course: { status: 'PUBLISHED' } },
    });
    if (!courseModule) throw new NotFoundException('Модуль не найден');
    return await this.prisma.lesson.findMany({
      where: { module: { id: moduleId, course: { id: courseId } } },
      orderBy: { position: 'asc' },
    });
  }
  async delete(id: string, courseId: string, moduleId: string, userId: string) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.lesson.delete({
      where: { id, module: { id: moduleId, course: { id: courseId } } },
    });
  }
}
