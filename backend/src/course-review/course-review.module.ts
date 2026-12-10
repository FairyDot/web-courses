import { Module } from '@nestjs/common';
import { CourseReviewService } from './course-review.service.js';
import { GigaChatService } from './gigachat.service.js';

@Module({
  providers: [CourseReviewService, GigaChatService],
  exports: [CourseReviewService],
})
export class CourseReviewModule {}
