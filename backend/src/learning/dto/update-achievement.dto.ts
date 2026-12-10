import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Length, Max, Min } from 'class-validator';
import { Trim } from '../../common/trim.decorator.js';
import { ACHIEVEMENT_ICONS } from '../achievement.constants.js';

export class UpdateAchievementDto {
  @IsOptional()
  @Trim()
  @IsString({ message: 'Название ачивки должно быть строкой' })
  @Length(2, 60, { message: 'Название ачивки — от 2 до 60 символов' })
  title?: string;

  @IsOptional()
  @Trim()
  @IsString({ message: 'Описание ачивки должно быть строкой' })
  @Length(2, 200, { message: 'Описание ачивки — от 2 до 200 символов' })
  description?: string;

  @IsOptional()
  @IsIn(ACHIEVEMENT_ICONS, { message: 'Неизвестная иконка' })
  icon?: string;

  @IsOptional()
  @IsInt({ message: 'Порог должен быть целым числом' })
  @Min(0, { message: 'Порог не может быть отрицательным' })
  @Max(1000, { message: 'Порог — не больше 1000' })
  threshold?: number;

  @IsOptional()
  @IsBoolean({ message: 'archived — логическое значение' })
  archived?: boolean;
}
