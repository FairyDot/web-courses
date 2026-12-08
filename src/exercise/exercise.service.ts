import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExerciseAnswer } from './interfaces/answer.interface.js';
import { CourseAccessService } from '../course/course-access.service.js';
import { ExerciseStrategyFactory } from './factories/exercise-strategy.factory.js';
import { CreateExerciseDto } from './dto/create-exericse.dto.js';
import { UpdateExerciseDto } from './dto/update-exericse.dto.js';
import { Prisma } from '../generated/prisma/client.js';
import { validateExercise, validateOptions } from './exercise-rules.js';

@Injectable()
export class ExerciseService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accessService: CourseAccessService,
    private readonly exerciseCheckFactory: ExerciseStrategyFactory,
  ) {}

  async getExerciseById(id: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id, lessonBlock: { lesson: { module: { course: { status: 'PUBLISHED' } } } } },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        hint: true,
        exerciseOptions: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            option: true,
            position: true,
          },
        },
        tags: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!exercise) throw new NotFoundException('Задание не найдено');
    return exercise;
  }

  async checkAnswer(
    id: string,
    answer: ExerciseAnswer,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    const exercise = await (tx ?? this.prisma).exercise.findUnique({
      where: { id },
      include: { exerciseOptions: true, lessonBlock: true },
    });
    if (!exercise) {
      throw new NotFoundException('Задание не найдено');
    }
    if (exercise.lessonBlock.type !== 'EXERCISE')
      throw new BadRequestException('Блок не является заданием');
    validateExercise(exercise.type, exercise.acceptedAnswers);
    if (exercise.type !== 'TEXT_INPUT')
      validateOptions(exercise.type, exercise.exerciseOptions);
    const strategy = this.exerciseCheckFactory.getStrategy(exercise.type);
    return strategy.check(exercise, answer, tx);
  }

  async create(
    courseId: string,
    moduleId: string,
    lessonId: string,
    lessonBlockId: string,
    userId: string,
    createExerciseDto: CreateExerciseDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    const block = await this.prisma.lessonBlock.findFirst({
      where: {
        id: lessonBlockId,
        type: 'EXERCISE',
        lesson: {
          id: lessonId,
          module: { id: moduleId, course: { id: courseId } },
        },
      },
    });
    if (!block) throw new NotFoundException('Блок задания не найден');
    validateExercise(createExerciseDto.type, createExerciseDto.acceptedAnswers);
    const existing = await this.prisma.exercise.findUnique({
      where: { lessonBlockId },
    });
    if (existing) throw new ConflictException('В этом блоке уже есть задание');

    return this.prisma.exercise.create({
      data: {
        title: createExerciseDto.title,
        description: createExerciseDto.description,
        type: createExerciseDto.type,
        lessonBlockId: lessonBlockId,
        explanation: createExerciseDto.explanation,
        hint: createExerciseDto.hint,
        acceptedAnswers: createExerciseDto.acceptedAnswers,
        tags: {
          connect: (createExerciseDto.tagIds ?? []).map((id) => ({ id })),
        },
      },
    });
  }

  async update(
    id: string,
    courseId: string,
    moduleId: string,
    lessonId: string,
    lessonBlockId: string,
    userId: string,
    updateExerciseDto: UpdateExerciseDto,
  ) {
    await this.accessService.ensureEditable(courseId, userId);
    return this.prisma.$transaction(
      async (tx) => {
        const where = {
          id,
          lessonBlock: {
            id: lessonBlockId,
            lesson: { id: lessonId, module: { id: moduleId, courseId } },
          },
        };
        const exercise = await tx.exercise.findFirst({
          where,
          include: {
            exerciseOptions: true,
            _count: { select: { attempts: true } },
          },
        });
        if (!exercise) throw new NotFoundException('Задание не найдено');
        const type = updateExerciseDto.type ?? exercise.type;
        const acceptedAnswers =
          updateExerciseDto.acceptedAnswers ?? exercise.acceptedAnswers;
        validateExercise(type, acceptedAnswers);
        if (
          exercise._count.attempts &&
          (type !== exercise.type ||
            JSON.stringify(acceptedAnswers) !==
              JSON.stringify(exercise.acceptedAnswers))
        ) {
          throw new ConflictException(
            'Нельзя менять ответы или тип задания с попытками',
          );
        }
        if (type === 'TEXT_INPUT' && exercise.exerciseOptions.length) {
          await tx.exerciseOption.deleteMany({ where: { exerciseId: id } });
        } else if (exercise.exerciseOptions.length) {
          validateOptions(type, exercise.exerciseOptions);
        }
        return tx.exercise.update({
          where,
          data: {
            title: updateExerciseDto.title,
            description: updateExerciseDto.description,
            type,
            explanation: updateExerciseDto.explanation,
            hint: updateExerciseDto.hint,
            acceptedAnswers,
            tags:
              updateExerciseDto.tagIds === undefined
                ? undefined
                : {
                    set: updateExerciseDto.tagIds.map((id) => ({ id })),
                  },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
  async findForEditor(id: string, courseId: string, userId: string) {
    await this.accessService.ensureAccess(courseId, userId);
    const exercise = await this.prisma.exercise.findUnique({
      where: {
        id,
        lessonBlock: { lesson: { module: { course: { id: courseId } } } },
      },
      include: {
        exerciseOptions: { orderBy: { position: 'asc' } },
        tags: true,
      },
    });
    if (!exercise) throw new NotFoundException('Задание не найдено');
    return exercise;
  }

  async delete(id: string, courseId: string, userId: string) {
    await this.accessService.ensureEditable(courseId, userId);

    return this.prisma.$transaction(async (tx) => {
      const exercise = await tx.exercise.findFirst({
        where: { id, lessonBlock: { lesson: { module: { courseId } } } },
      });
      if (!exercise) throw new NotFoundException('Задание не найдено');
      await tx.lessonBlock.delete({ where: { id: exercise.lessonBlockId } });
      return exercise;
    });
  }
}
