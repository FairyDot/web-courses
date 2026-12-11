import { PartialType } from '@nestjs/mapped-types';
import { CreateExerciseDto } from './create-exercise.dto.js';

export class UpdateExerciseDto extends PartialType(CreateExerciseDto, {
  skipNullProperties: false,
}) {}
