import { IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateTagDto {
  @Trim()
  @IsString({ message: 'Название тега должно быть строкой' })
  @Matches(/\S/, { message: 'Заполните название тега' })
  @MaxLength(100, { message: 'Название тега — максимум 100 символов' })
  name: string;
}
