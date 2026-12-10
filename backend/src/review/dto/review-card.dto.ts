import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class ReviewCardDto {
  @IsUUID(undefined, { message: 'Неверный тег' })
  tagId: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'Ответ должен быть строкой' })
  @MaxLength(500, { message: 'Ответ — максимум 500 символов' })
  answer?: string;

  @IsOptional()
  @IsBoolean({ message: 'remembered — логическое значение' })
  remembered?: boolean;
}
