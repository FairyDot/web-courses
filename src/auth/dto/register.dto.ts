import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterRequest {
  @IsString({ message: 'Имя должно быть строкой' })
  @Length(2, 24, { message: 'Длина должна быть от 2 до 24 символов' })
  @IsNotEmpty({ message: 'Имя обязательно для заполнения' })
  name: string;
  @IsString({ message: 'Почта должна быть строкой' })
  @IsEmail({}, { message: 'Некорректный формат почты' })
  @IsNotEmpty({ message: 'Почта обязательна для заполнения' })
  email: string;
  @IsString({ message: 'Пароль должен быть строкой' })
  @IsNotEmpty({ message: 'Пароль обязателен для заполнения' })
  @MinLength(6, { message: 'Пароль должен содержать не менее 6 символов' })
  @MaxLength(128, { message: 'Пароль должен содержать не более 128 символов' })
  password: string;
}
