import { IsBoolean, IsInt, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class CreateOptionDto {
  @Trim()
  @IsString({ message: 'Вариант ответа должен быть строкой' })
  @Matches(/\S/, { message: 'Вариант ответа не может быть пустым' })
  @MaxLength(500, { message: 'Вариант ответа — максимум 500 символов' })
  option: string;

  @IsInt({ message: 'Позиция должна быть целым числом' })
  @Min(1, { message: 'Позиция начинается с 1' })
  @Max(2147483647, { message: 'Слишком большая позиция' })
  position: number;

  @IsBoolean({ message: 'Отметка правильности — true или false' })
  isValid: boolean;
}
