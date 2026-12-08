import { IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateLessonDto {
  @Trim()
  @IsString({ message: 'Название урока должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните название урока' })
  @MinLength(2, { message: 'Название урока — минимум 2 символа' })
  @MaxLength(120, { message: 'Название урока — максимум 120 символов' })
  name: string;

  @IsInt({ message: 'Позиция должна быть целым числом' })
  @Min(1, { message: 'Позиция начинается с 1' })
  @Max(2147483647, { message: 'Слишком большая позиция' })
  position: number;

  @Trim()
  @IsString({ message: 'Описание урока должно быть строкой' })
  @MaxLength(4000, { message: 'Описание урока — максимум 4000 символов' })
  description: string;
}
