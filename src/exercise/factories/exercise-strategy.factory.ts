import { BadRequestException, Injectable } from '@nestjs/common';
import { MultipleChoiceStrategy } from '../strategies/multiple-choice.strategy.js';
import { SingleChoiceStrategy } from '../strategies/single-choice.strategy.js';
import { TextCheckStrategy } from '../strategies/text-check.strategy.js';
import type { Exercise } from '../../generated/prisma/client.js';
import { ExerciseCheckStrategy } from '../strategies/exercise-check.strategy.js';
@Injectable()
export class ExerciseStrategyFactory {
  constructor(
    private readonly singleChoice: SingleChoiceStrategy,
    private readonly multipleChoice: MultipleChoiceStrategy,
    private readonly textCheck: TextCheckStrategy,
  ) {}
  getStrategy(type: Exercise['type']): ExerciseCheckStrategy {
    switch (type) {
      case 'SINGLE_CHOICE':
        return this.singleChoice;
      case 'MULTIPLE_CHOICE':
        return this.multipleChoice;
      case 'TEXT_INPUT':
        return this.textCheck;
      default:
        throw new BadRequestException(
          `Проверка задания типа ${type} пока не поддерживается`,
        );
    }
  }
}
