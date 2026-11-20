import { IsDefined, IsObject, IsUUID } from 'class-validator';
import type { ExerciseAnswer } from '../../exercise/interfaces/answer.interface.js';

export class SubmitAttemptDto {
  @IsUUID()
  exerciseId: string;
  @IsDefined()
  @IsObject()
  exerciseAnswer: ExerciseAnswer;
}
