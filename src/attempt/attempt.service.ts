import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ExerciseService } from '../exercise/exercise.service.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@Injectable()
export class AttemptService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly exerciseService: ExerciseService,
  ) {}

  async submitAttempt(userId: string, dto: SubmitAttemptDto) {
    const { exerciseId, optionId } = dto;
    const option_check = await this.exerciseService.checkAnswer(
      exerciseId,
      optionId,
    );
    const attempt = await this.prisma.attempt.create({
      data: {
        answer: { optionId },
        status: option_check ? 'PASSED' : 'FAILED',
        userId: userId,
        exerciseId: exerciseId,
      },
    });
    return attempt;
  }
}
