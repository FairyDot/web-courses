import { IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';

export class RequestChangesDto {
  @Trim()
  @IsString({ message: 'Комментарий должен быть строкой' })
  @Matches(/\S/, { message: 'Укажите причину возврата курса' })
  @MaxLength(2000, { message: 'Комментарий — максимум 2000 символов' })
  reviewComment: string;
}
