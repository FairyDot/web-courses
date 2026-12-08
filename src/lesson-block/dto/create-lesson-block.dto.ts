import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { LessonBlockType } from '../../generated/prisma/enums.js';

export class CreateLessonBlockDto {
  @IsEnum(LessonBlockType, { message: 'Тип шага — TEXT или EXERCISE' })
  type: LessonBlockType;

  @IsInt({ message: 'Позиция должна быть целым числом' })
  @Min(1, { message: 'Позиция начинается с 1' })
  @Max(2147483647, { message: 'Слишком большая позиция' })
  position: number;

  @IsOptional()
  @IsString({ message: 'Текст шага должен быть строкой' })
  @MaxLength(40000, { message: 'Текст шага — максимум 40000 символов' })
  content?: string;
}
