import { Module } from '@nestjs/common';
import { AttemptService } from './attempt.service.js';
import { AttemptController } from './attempt.controller.js';
import { ExerciseModule } from '../exercise/exercise.module.js';
import { LessonModule } from '../lesson/lesson.module.js';

@Module({
  imports: [ExerciseModule, LessonModule],
  controllers: [AttemptController],
  providers: [AttemptService],
})
export class AttemptModule {}
