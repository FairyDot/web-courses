import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsObject,
  IsString,
  IsUUID,
  Matches,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import type { ExerciseAnswer } from '../../exercise/interfaces/answer.interface.js';
import { Type } from 'class-transformer';

export class ExerciseAnswerDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsUUID()
  option_id?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  options_ids?: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @Matches(/\S/, {
    message: 'Ответ должен содержать хотя бы один непробельный символ',
  })
  text?: string;
}
export class SubmitAttemptDto {
  @IsUUID()
  exerciseId: string;
  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => ExerciseAnswerDto)
  exerciseAnswer: ExerciseAnswerDto;
}
