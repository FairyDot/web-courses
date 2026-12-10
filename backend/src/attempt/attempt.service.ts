import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ExerciseService } from '../exercise/exercise.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { learnableCourse } from '../course/learner-access.js';
import { TagStatService } from '../learning/tag-stat.service.js';
import { LearningService } from '../learning/learning.service.js';
import { ActivityService } from '../learning/activity.service.js';

import { HINT_AFTER_FAILS } from '../learning/hint.js';

type StoredAnswer = { option_id?: string; option_ids?: string[]; text?: string };

const answerKey = (value: unknown) => {
  const a = (value ?? {}) as StoredAnswer;
  return JSON.stringify([
    a.option_id ?? null,
    a.option_ids ? [...a.option_ids].sort() : null,
    a.text?.trim().toLocaleLowerCase() ?? null,
  ]);
};

@Injectable()
export class AttemptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exerciseService: ExerciseService,
    private readonly tagStats: TagStatService,
    private readonly learning: LearningService,
    private readonly activity: ActivityService,
  ) {}

  async submitAttempt(userId: string, dto: SubmitAttemptDto) {
    const { exerciseId, exerciseAnswer } = dto;
    const answer: StoredAnswer = {
      option_id: exerciseAnswer.option_id,
      option_ids: exerciseAnswer.option_ids,
      text: exerciseAnswer.text,
    };
    const result = await this.prisma.$transaction(
      async (tx) => {
        const exercise = await tx.exercise.findFirst({
          where: {
            id: exerciseId,
            lessonBlock: { lesson: { module: { course: learnableCourse(userId) } } },
          },
          select: {
            hint: true,
            lessonBlockId: true,
            tags: { select: { id: true } },
          },
        });
        if (!exercise) throw new NotFoundException('Задание не найдено');
        const isValid = await this.exerciseService.checkAnswer(
          exerciseId,
          exerciseAnswer,
          tx,
        );
        const solved = await tx.lessonBlockProgress.findUnique({
          where: { userId_blockId: { userId, blockId: exercise.lessonBlockId } },
          select: { id: true },
        });
        const previous = await tx.attempt.findFirst({
          where: { userId, exerciseId, status: 'FAILED' },
          orderBy: { createdAt: 'desc' },
          select: { answer: true },
        });
        const attempt = await tx.attempt.create({
          data: {
            answer,
            status: isValid ? 'PASSED' : 'FAILED',
            userId,
            exerciseId,
          },
        });
        const repeated = previous && answerKey(previous.answer) === answerKey(answer);
        if (!isValid && !solved && !repeated && exercise.tags.length) {
          await this.tagStats.recordMistake(
            tx,
            userId,
            exercise.tags.map((t) => t.id),
          );
        }
        if (isValid) {
          await tx.lessonBlockProgress.upsert({
            where: { userId_blockId: { userId, blockId: exercise.lessonBlockId } },
            update: {},
            create: { userId, blockId: exercise.lessonBlockId },
          });
        }
        const failedAttempts = await tx.attempt.count({
          where: { userId, exerciseId, status: 'FAILED' },
        });
        return { attempt, isValid, failedAttempts, exercise };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );

    const newAchievements = result.isValid
      ? await this.learning.afterBlockCompleted(userId, result.exercise.lessonBlockId)
      : (await this.activity.record(userId), []);
    const showHint =
      !result.isValid &&
      result.failedAttempts >= HINT_AFTER_FAILS &&
      Boolean(result.exercise.hint);
    return {
      ...result.attempt,
      failedAttempts: result.failedAttempts,
      hint: showHint ? result.exercise.hint : null,
      newAchievements,
    };
  }
}
