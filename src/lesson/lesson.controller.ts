import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { LessonService } from './lesson.service.js';
import { LessonProgressService } from './lesson-progress.service.js';

@Authorization()
@Controller('course/lesson')
export class LessonController {
  constructor(
    private readonly lessonService: LessonService,
    private readonly progressService: LessonProgressService,
  ) {}

  @Get(':id')
  getLessonById(
    @Param('id', ParseUUIDPipe) id: string,
    @Authorizate('id') userId: string,
  ) {
    return this.lessonService.getLessonById(id, userId);
  }

  @Post(':lessonId/blocks/:blockId/complete')
  completeTextBlock(
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('blockId', ParseUUIDPipe) blockId: string,
    @Authorizate('id') userId: string,
  ) {
    return this.progressService.completeTextBlock(userId, lessonId, blockId);
  }
}
