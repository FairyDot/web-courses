import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseAccessService } from '../course/course-access.service.js';
import { CreateOptionDto } from './dto/create-option.dto.js';
import { UpdateOptionDto } from './dto/update-option.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { validateOptions } from './exercise-rules.js';

@Injectable()
export class ExerciseOptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
  ) {}

  private async getExercise(
    tx: Prisma.TransactionClient,
    exerciseId: string,
    courseId: string,
  ) {
    const exercise = await tx.exercise.findFirst({
      where: {
        id: exerciseId,
        lessonBlock: { lesson: { module: { courseId } } },
      },
      include: {
        exerciseOptions: true,
        _count: { select: { attempts: true } },
      },
    });
    if (!exercise) throw new NotFoundException('Задание не найдено');
    if (exercise._count.attempts) {
      throw new ConflictException(
        'Нельзя менять варианты задания с попытками. Создайте новое задание',
      );
    }
    return exercise;
  }

  async saveOptions(
    exerciseId: string,
    courseId: string,
    userId: string,
    options: CreateOptionDto[],
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.$transaction(
      async (tx) => {
        const exercise = await this.getExercise(tx, exerciseId, courseId);
        validateOptions(exercise.type, options);
        await tx.exerciseOption.deleteMany({ where: { exerciseId } });
        await tx.exerciseOption.createMany({
          data: options.map((option) => ({
            exerciseId,
            option: option.option,
            position: option.position,
            isValid: option.isValid,
          })),
        });
        return tx.exerciseOption.findMany({
          where: { exerciseId },
          orderBy: { position: 'asc' },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async update(
    id: string,
    exerciseId: string,
    courseId: string,
    userId: string,
    dto: UpdateOptionDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.$transaction(
      async (tx) => {
        const exercise = await this.getExercise(tx, exerciseId, courseId);
        const option = exercise.exerciseOptions.find(
          (option) => option.id === id,
        );
        if (!option) throw new NotFoundException('Вариант не найден');
        const data = {
          option: dto.option ?? option.option,
          position: dto.position ?? option.position,
          isValid: dto.isValid ?? option.isValid,
        };
        validateOptions(
          exercise.type,
          exercise.exerciseOptions.map((option) =>
            option.id === id ? data : option,
          ),
        );
        return tx.exerciseOption.update({ where: { id, exerciseId }, data });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async delete(
    id: string,
    exerciseId: string,
    courseId: string,
    userId: string,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.$transaction(
      async (tx) => {
        const exercise = await this.getExercise(tx, exerciseId, courseId);
        if (!exercise.exerciseOptions.some((option) => option.id === id)) {
          throw new NotFoundException('Вариант не найден');
        }
        validateOptions(
          exercise.type,
          exercise.exerciseOptions.filter((option) => option.id !== id),
        );
        return tx.exerciseOption.delete({ where: { id, exerciseId } });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }

  async findOne(courseId: string, exerciseId: string, id: string) {
    const option = await this.prisma.exerciseOption.findFirst({
      where: {
        id,
        exerciseId,
        exercise: { lessonBlock: { lesson: { module: { courseId, course: { status: 'PUBLISHED' } } } } },
      },
      select: { id: true, option: true, position: true },
    });
    if (!option) throw new NotFoundException('Вариант не найден');
    return option;
  }

  async findOneEditor(
    courseId: string,
    exerciseId: string,
    id: string,
    userId: string,
  ) {
    await this.accessService.ensureAccess(courseId, userId);
    const option = await this.prisma.exerciseOption.findFirst({
      where: {
        id,
        exerciseId,
        exercise: { lessonBlock: { lesson: { module: { courseId } } } },
      },
    });
    if (!option) throw new NotFoundException('Вариант не найден');
    return option;
  }
}
