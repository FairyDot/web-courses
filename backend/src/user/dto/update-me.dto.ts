import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class UpdateMeDto {
  @Trim()
  @IsString({ message: 'Имя должно быть строкой' })
  @Length(2, 24, { message: 'Имя — от 2 до 24 символов' })
  name: string;
}
