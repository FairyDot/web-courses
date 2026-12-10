import { IsDefined, IsObject, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ExerciseAnswerDto } from '../../attempt/dto/submit-attempt.dto.js';

export class ReviewExerciseDto {
  @IsUUID(undefined, { message: 'Неверный тег' })
  tagId: string;

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ExerciseAnswerDto)
  exerciseAnswer: ExerciseAnswerDto;
}
