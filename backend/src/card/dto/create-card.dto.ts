import { ArrayMaxSize, ArrayUnique, IsArray, IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { CardType } from '../../generated/prisma/enums.js';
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

  @IsOptional()
  @IsEnum(CardType, { message: 'Тип карточки — INPUT или THEORY' })
  type?: CardType;

  @IsOptional()
  @IsArray({ message: 'Теги — это список' })
  @ArrayUnique({ message: 'Теги не должны повторяться' })
  @IsUUID(undefined, { each: true, message: 'Неверный тег' })
  @ArrayMaxSize(20, { message: 'Тегов — не больше 20' })
  tagIds?: string[];
}
