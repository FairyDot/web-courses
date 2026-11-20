import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExerciseService } from '../exercise/exercise.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';
import { LessonProgressService } from '../lesson/lesson-progress.service.js';

@Injectable()
export class AttemptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exerciseService: ExerciseService,
    private readonly lessonProgress: LessonProgressService,
  ) {}

  async submitAttempt(userId: string, dto: SubmitAttemptDto) {
    const { exerciseId, exerciseAnswer } = dto;
    const option_check = await this.exerciseService.checkAnswer(
      exerciseId,
      exerciseAnswer,
    );
    if (option_check) {
      const existingAttempt = await this.prisma.attempt.findFirst({
        where: { userId, exerciseId, status: 'PASSED' },
        select: {
          id: true,
          status: true,
          answer: true,
          exerciseId: true,
          createdAt: true,
        },
      });
      if (existingAttempt) {
        await this.lessonProgress.completeExerciseBlock(userId, exerciseId);
        return existingAttempt;
      }
    }
    const attempt = await this.prisma.attempt.create({
      data: {
        answer: { ...exerciseAnswer },
        status: option_check ? 'PASSED' : 'FAILED',
        userId: userId,
        exerciseId: exerciseId,
      },
    });

    if (attempt.status === 'PASSED')
      await this.lessonProgress.completeExerciseBlock(userId, exerciseId);
    return attempt;
  }
}
