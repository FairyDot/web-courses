import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { LessonBlockType } from '../../generated/prisma/enums.js';

export class CreateLessonBlockDto {
  @IsEnum(LessonBlockType)
  type: LessonBlockType;

  @IsInt()
  @Min(1)
  position: number;

  @IsOptional()
  @IsString()
  content?: string;
}
