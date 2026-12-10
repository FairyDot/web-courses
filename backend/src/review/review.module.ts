import { Module } from '@nestjs/common';
import { ExerciseModule } from '../exercise/exercise.module.js';
import { LearningModule } from '../learning/learning.module.js';
import { ReviewController } from './review.controller.js';
import { ReviewService } from './review.service.js';

@Module({
  imports: [ExerciseModule, LearningModule],
  controllers: [ReviewController],
  providers: [ReviewService],
})
export class ReviewModule {}
