import { AuthModule } from '../auth/auth.module.js';
import { Module } from '@nestjs/common';
import { LessonService } from './lesson.service.js';
import { LessonController } from './lesson.controller.js';
import { LessonProgressService } from './lesson-progress.service.js';
import { CourseModule } from '../course/course.module.js';
import { LearningModule } from '../learning/learning.module.js';

@Module({
  imports: [AuthModule, CourseModule, LearningModule],
  exports: [LessonProgressService],
  controllers: [LessonController],
  providers: [LessonService, LessonProgressService],
})
export class LessonModule {}
