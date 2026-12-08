import { IsInt, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateCourseModuleDto {
  @Trim()
  @IsString({ message: 'Название модуля должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните название модуля' })
  @MinLength(3, { message: 'Название модуля — минимум 3 символа' })
  @MaxLength(120, { message: 'Название модуля — максимум 120 символов' })
  name: string;

  @IsInt({ message: 'Позиция должна быть целым числом' })
  @Min(1, { message: 'Позиция начинается с 1' })
  @Max(2147483647, { message: 'Слишком большая позиция' })
  position: number;
}
