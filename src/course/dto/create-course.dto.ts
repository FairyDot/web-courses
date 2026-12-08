import { IsString, Length, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateCourseDto {
  @Trim()
  @IsString({ message: 'Название курса должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните название курса' })
  @Length(2, 50, { message: 'Название курса — от 2 до 50 символов' })
  name: string;

  @Trim()
  @IsString({ message: 'Описание курса должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните описание курса' })
  @MaxLength(4000, { message: 'Описание курса — максимум 4000 символов' })
  description: string;
}
