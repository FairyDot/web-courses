import { Module } from '@nestjs/common';
import { ExerciseService } from './exercise.service.js';
import { ExerciseController } from './exercise.controller.js';
import { CourseModule } from '../course/course.module.js';
import { ExerciseStrategyFactory } from './factories/exercise-strategy.factory.js';
import { SingleChoiceStrategy } from './strategies/single-choice.strategy.js';
import { MultipleChoiceStrategy } from './strategies/multiple-choice.strategy.js';
import { TextCheckStrategy } from './strategies/text-check.strategy.js';
import { ExerciseOptionService } from './exercise-options.service.js';

import { ExercisePathGuard } from './guards/exercise-path.guard.js';

@Module({
  controllers: [ExerciseController],
  providers: [
    ExerciseService,
    ExercisePathGuard,
    ExerciseStrategyFactory,
    SingleChoiceStrategy,
    MultipleChoiceStrategy,
    TextCheckStrategy,
    ExerciseOptionService,
  ],
  exports: [ExerciseService],
  imports: [CourseModule],
})
export class ExerciseModule {}
