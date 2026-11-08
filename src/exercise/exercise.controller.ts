import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ExerciseService } from './exercise.service.js';

@Controller('exercise')
export class ExerciseController {
  constructor(private readonly exerciseService: ExerciseService) {}

  @Get(':id')
  getExerciseById(@Param('id', ParseUUIDPipe) id: string) {
    return this.exerciseService.getExerciseById(id);
  }
}
