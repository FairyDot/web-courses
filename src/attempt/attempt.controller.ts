import { Controller, Post, Body } from '@nestjs/common';
import { AttemptService } from './attempt.service.js';
import { ExerciseScalarFieldEnum } from '../generated/prisma/internal/prismaNamespace.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@Controller('attempts')
export class AttemptController {
  constructor(private readonly attemptService: AttemptService) {}

  @Post()
  submitAttempt(@Body() dto: SubmitAttemptDto) {
    const userId = '1dd18053-e730-45d2-816f-c5634e74337b';
    return this.attemptService.submitAttempt(userId, dto);
  }
}
