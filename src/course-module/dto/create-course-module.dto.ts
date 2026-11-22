import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsUUID,
  Matches,
  MinLength,
} from 'class-validator';

export class CreateCourseModuleDto {
  @IsString()
  @MinLength(3)
  @Matches(/\S/)
  name: string;
  @IsNumber()
  position: number;
  @IsString()
  @IsUUID()
  @IsNotEmpty()
  courseId: string;
}
