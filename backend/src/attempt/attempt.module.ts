import { AuthModule } from '../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { AttemptService } from './attempt.service.js';
import { AttemptController } from './attempt.controller.js';
import { ExerciseModule } from '../exercise/exercise.module.js';
import { LessonModule } from '../lesson/lesson.module.js';
import { LearningModule } from '../learning/learning.module.js';

@Module({
  imports: [AuthModule, ExerciseModule, LessonModule, LearningModule],
  controllers: [AttemptController],
  providers: [AttemptService],
})
export class AttemptModule {}
