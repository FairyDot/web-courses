import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  ArrayUnique,
  Matches,
  ValidateIf,
} from 'class-validator';
import { Exercise_Type } from '../../generated/prisma/enums.js';

export class CreateExerciseDto {
  @IsString()
  @Matches(/\S/)
  title: string;

  @IsString()
  @Matches(/\S/)
  description: string;

  @IsEnum(Exercise_Type)
  type: Exercise_Type;

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsString()
  hint?: string;

  @IsArray()
  @IsString({ each: true })
  @Matches(/\S/, { each: true })
  acceptedAnswers: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  tagIds?: string[];
}
