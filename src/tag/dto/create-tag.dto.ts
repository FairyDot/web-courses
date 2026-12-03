import { IsString, Matches, MaxLength } from 'class-validator';

export class CreateTagDto {
  @IsString()
  @Matches(/\S/)
  @MaxLength(100)
  name: string;
}
