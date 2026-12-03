import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
  Matches,
} from 'class-validator';

export class CreateOptionDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  option: string;
  @IsInt()
  @Min(1)
  position: number;
  @IsBoolean()
  isValid: boolean;
}
