import { Body, Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { LessonService } from './lesson.service.js';
import { identity } from 'rxjs';
import { LessonProgressService } from './lesson-progress.service.js';

@Controller('lesson')
export class LessonController {
  constructor(
    private readonly lessonService: LessonService,
    private readonly progressService: LessonProgressService,
  ) {}

  @Get(':id')
  getLessonById(@Param('id', ParseUUIDPipe) id: string) {
    return this.lessonService.getLessonById(id);
  }
}
