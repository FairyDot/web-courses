import {
  IsInt,
  IsNumber,
  IsString,
  Matches,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCourseModuleDto {
  @IsString()
  @MinLength(3)
  @Matches(/\S/)
  name: string;
  @IsInt()
  @Min(1)
  position: number;
}
