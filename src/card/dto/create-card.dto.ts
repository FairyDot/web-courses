import { IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateCardDto {
  @Trim()
  @IsString({ message: 'Название карточки должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните название карточки' })
  @MaxLength(120, { message: 'Название карточки — максимум 120 символов' })
  name: string;

  @Trim()
  @IsString({ message: 'Вопрос карточки должен быть строкой' })
  @Matches(/\S/, { message: 'Заполните вопрос карточки' })
  @MaxLength(4000, { message: 'Вопрос карточки — максимум 4000 символов' })
  content: string;

  @Trim()
  @IsString({ message: 'Ответ на карточку должен быть строкой' })
  @Matches(/\S/, { message: 'Заполните ответ на карточку' })
  @MaxLength(1000, { message: 'Ответ на карточку — максимум 1000 символов' })
  correctAnswer: string;
}
