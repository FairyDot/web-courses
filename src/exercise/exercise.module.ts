import { Module } from '@nestjs/common';
import { ExerciseService } from './exercise.service.js';
import { ExerciseController } from './exercise.controller.js';

@Module({
  controllers: [ExerciseController],
  providers: [ExerciseService],
  exports: [ExerciseService],
})
export class ExerciseModule {}
