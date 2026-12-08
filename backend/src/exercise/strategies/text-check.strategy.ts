import type { Prisma } from '../../generated/prisma/client.js';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Exercise } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExerciseAnswer } from '../interfaces/answer.interface.js';
import { ExerciseCheckStrategy } from './exercise-check.strategy.js';

@Injectable()
export class TextCheckStrategy implements ExerciseCheckStrategy {
  constructor(private readonly prisma: PrismaService) {}
  async check(
    exercise: Exercise,
    answer: ExerciseAnswer,
    _tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    if (!answer.text || answer.option_id || answer.option_ids)
      throw new BadRequestException('Строка ответа не должна быть пустой');
    return exercise.acceptedAnswers.some(
      (correctAnswer) =>
        correctAnswer.trim().toLocaleLowerCase() ===
        answer.text?.trim().toLocaleLowerCase(),
    );
  }
}
