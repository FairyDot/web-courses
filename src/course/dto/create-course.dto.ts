import { IsString, Length, Matches } from 'class-validator';

export class CreateCourseDto {
  @Length(2, 50)
  @IsString()
  @Matches('/\SS/')
  name: string;
}
