import { IsString, IsUUID, Length, Matches } from 'class-validator';

export class CreateCourseDto {
  @Length(2, 50)
  @IsString()
  @Matches('/\S/')
  name: string;
}
