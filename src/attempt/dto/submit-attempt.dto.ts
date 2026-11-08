import { IsUUID } from 'class-validator';

export class SubmitAttemptDto {
  @IsUUID()
  exerciseId: string;
  @IsUUID()
  optionId: string;
}
