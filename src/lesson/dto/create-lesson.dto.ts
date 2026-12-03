import { IsInt, IsString, Matches, Min, MinLength } from 'class-validator';

export class CreateLessonDto {
  @IsString()
  @MinLength(2)
  @Matches(/\S/)
  name: string;
  @IsInt()
  @Min(1)
  position: number;
  @IsString()
  description: string;
}
