import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { ExerciseService } from '../exercise/exercise.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@Injectable()
export class AttemptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exerciseService: ExerciseService,
  ) {}

  async submitAttempt(userId: string, dto: SubmitAttemptDto) {
    const { exerciseId, exerciseAnswer } = dto;
    return this.prisma.$transaction(
      async (tx) => {
        const exercise = await tx.exercise.findUnique({
          where: { id: exerciseId, lessonBlock: { lesson: { module: { course: { status: 'PUBLISHED' } } } } },
        });
        if (!exercise) throw new NotFoundException('Задание не найдено');
        const isValid = await this.exerciseService.checkAnswer(
          exerciseId,
          exerciseAnswer,
          tx,
        );
        const attempt = await tx.attempt.create({
          data: {
            answer: {
              option_id: exerciseAnswer.option_id,
              option_ids: exerciseAnswer.option_ids,
              text: exerciseAnswer.text,
            },
            status: isValid ? 'PASSED' : 'FAILED',
            userId,
            exerciseId,
          },
        });
        if (isValid) {
          await tx.lessonBlockProgress.upsert({
            where: {
              userId_blockId: { userId, blockId: exercise.lessonBlockId },
            },
            update: {},
            create: { userId, blockId: exercise.lessonBlockId },
          });
        }
        return attempt;
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  }
}
