import type { Prisma } from '../../generated/prisma/client.js';
import { BadRequestException, Injectable } from '@nestjs/common';
import { Exercise } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { ExerciseAnswer } from '../interfaces/answer.interface.js';
import { ExerciseCheckStrategy } from './exercise-check.strategy.js';

@Injectable()
export class SingleChoiceStrategy implements ExerciseCheckStrategy {
  constructor(private readonly prisma: PrismaService) {}
  async check(
    exercise: Exercise,
    answer: ExerciseAnswer,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    if (!answer.option_id || answer.option_ids || answer.text)
      throw new BadRequestException('Необходимо выбрать вариант ответа');

    const selectedOption = await (tx ?? this.prisma).exerciseOption.findUnique({
      where: { id: answer.option_id, exerciseId: exercise.id },
      select: { isValid: true },
    });
    if (!selectedOption) {
      throw new BadRequestException(
        'Вариант ответа не найден или не принадлежит заданию',
      );
    }
    return selectedOption.isValid;
  }
}
