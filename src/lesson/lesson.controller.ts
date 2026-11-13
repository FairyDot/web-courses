import { Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { LessonService } from './lesson.service.js';
import { LessonProgressService } from './lesson-progress.service.js';

@Controller('course/lesson')
export class LessonController {
  constructor(
    private readonly lessonService: LessonService,
    private readonly progressService: LessonProgressService,
  ) {}

  @Get(':id')
  getLessonById(@Param('id', ParseUUIDPipe) id: string) {
    const userId = '1dd18053-e730-45d2-816f-c5634e74337b';
    return this.lessonService.getLessonById(id, userId);
  }

  @Post(':lessonId/blocks/:blockId/complete')
  completeTextBlock(
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('blockId', ParseUUIDPipe) blockId: string,
  ) {
    const userId = '1dd18053-e730-45d2-816f-c5634e74337b';
    return this.progressService.completeTextBlock(userId, lessonId, blockId);
  }
}
