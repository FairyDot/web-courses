import { IsEmail, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class RegisterRequest {
  @Trim()
  @IsString({ message: 'Имя должно быть строкой' })
  @Matches(/\S/, { message: 'Имя обязательно для заполнения' })
  @Length(2, 24, { message: 'Имя — от 2 до 24 символов' })
  name: string;

  @Trim()
  @IsString({ message: 'Почта должна быть строкой' })
  @MaxLength(254, { message: 'Почта — максимум 254 символа' })
  @IsEmail({}, { message: 'Некорректный формат почты' })
  email: string;

  @IsString({ message: 'Пароль должен быть строкой' })
  @MinLength(6, { message: 'Пароль должен содержать не менее 6 символов' })
  @MaxLength(128, { message: 'Пароль должен содержать не более 128 символов' })
  password: string;
}
