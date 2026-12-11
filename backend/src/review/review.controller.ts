import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { ReviewService } from './review.service.js';
import { ReviewExerciseDto } from './dto/review-exercise.dto.js';
import { ReviewCardDto } from './dto/review-card.dto.js';

@Authorization()
@Controller('review')
export class ReviewController {
  constructor(private readonly review: ReviewService) {}

  @Get('due')
  due(
    @CurrentUser('id') userId: string,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.review.due(userId, limit);
  }

  @Get('stats')
  stats(@CurrentUser('id') userId: string) {
    return this.review.stats(userId);
  }

  @Post('exercise/:id')
  answerExercise(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ReviewExerciseDto,
  ) {
    return this.review.answerExercise(userId, id, dto);
  }

  @Post('card/:id')
  answerCard(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('id') userId: string,
    @Body() dto: ReviewCardDto,
  ) {
    return this.review.answerCard(userId, id, dto);
  }
}
