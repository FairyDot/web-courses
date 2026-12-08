import { Module } from '@nestjs/common';
import { CourseModule } from '../course/course.module.js';
import { LessonBlockController } from './lesson-block.controller.js';
import { LessonBlockService } from './lesson-block.service.js';

@Module({
  imports: [CourseModule],
  controllers: [LessonBlockController],
  providers: [LessonBlockService],
})
export class LessonBlockModule {}
