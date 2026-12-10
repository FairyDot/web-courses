import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { Exercise_Type } from '../../generated/prisma/enums.js';
import { Trim } from '../../common/trim.decorator.js';

export class CreateExerciseDto {
  @Trim()
  @IsString({ message: 'Заголовок должен быть строкой' })
  @Matches(/\S/, { message: 'Заполните заголовок задания' })
  @MaxLength(200, { message: 'Заголовок — максимум 200 символов' })
  title: string;

  @Trim()
  @IsString({ message: 'Вопрос должен быть строкой' })
  @Matches(/\S/, { message: 'Заполните вопрос задания' })
  @MaxLength(4000, { message: 'Вопрос — максимум 4000 символов' })
  description: string;

  @IsEnum(Exercise_Type, { message: 'Неизвестный тип задания' })
  type: Exercise_Type;

  @IsOptional()
  @Trim()
  @IsString({ message: 'Объяснение должно быть строкой' })
  @MaxLength(4000, { message: 'Объяснение — максимум 4000 символов' })
  explanation?: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'Подсказка должна быть строкой' })
  @MaxLength(1000, { message: 'Подсказка — максимум 1000 символов' })
  hint?: string;

  @Trim()
  @IsArray({ message: 'Допустимые ответы — это список' })
  @ArrayMaxSize(10, { message: 'Допустимых ответов — не больше 10' })
  @ArrayUnique({ message: 'Допустимые ответы не должны повторяться' })
  @IsString({ each: true, message: 'Каждый допустимый ответ — строка' })
  @Matches(/\S/, { each: true, message: 'Допустимый ответ не может быть пустым' })
  @MaxLength(500, { each: true, message: 'Каждый допустимый ответ — максимум 500 символов' })
  acceptedAnswers: string[];

  @ValidateIf((_, value) => value !== undefined)
  @IsArray()
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  @ArrayMaxSize(50)
  tagIds?: string[];
}
