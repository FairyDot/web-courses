import type { Prisma } from '../../generated/prisma/client.js';
import { BadRequestException, Injectable } from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service.js';
import type { Exercise } from '../../generated/prisma/client.js';
import type { ExerciseCheckStrategy } from './exercise-check.strategy.js';
import { ExerciseAnswer } from '../interfaces/answer.interface.js';

@Injectable()
export class MultipleChoiceStrategy implements ExerciseCheckStrategy {
  constructor(private readonly prisma: PrismaService) {}

  async check(
    exercise: Exercise,
    answer: ExerciseAnswer,
    tx?: Prisma.TransactionClient,
  ): Promise<boolean> {
    const ids = answer.option_ids;

    if (!ids?.length || answer.option_id || answer.text) {
      throw new BadRequestException('Выберите варианты ответа');
    }

    const options = await (tx ?? this.prisma).exerciseOption.findMany({
      where: {
        exerciseId: exercise.id,
      },
      select: {
        id: true,
        isValid: true,
      },
    });

    const availableIds = new Set(options.map((option) => option.id));

    const selectedIds = new Set(ids);

    if (
      selectedIds.size !== ids.length ||
      !ids.every((id) => availableIds.has(id))
    ) {
      throw new BadRequestException(
        'Ответ содержит неизвестные или повторяющиеся варианты',
      );
    }

    const correctIds = new Set(
      options.filter((option) => option.isValid).map((option) => option.id),
    );

    return (
      selectedIds.size === correctIds.size &&
      ids.every((id) => correctIds.has(id))
    );
  }
}
