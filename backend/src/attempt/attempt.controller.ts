import { Controller, Post, Body } from '@nestjs/common';
import { AttemptService } from './attempt.service.js';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { SubmitAttemptDto } from './dto/submit-attempt.dto.js';

@Authorization()
@Controller('attempts')
export class AttemptController {
  constructor(private readonly attemptService: AttemptService) {}
  @Post()
  submitAttempt(
    @Body() dto: SubmitAttemptDto,
    @Authorizate('id') userId: string,
  ) {
    return this.attemptService.submitAttempt(userId, dto);
  }
}
