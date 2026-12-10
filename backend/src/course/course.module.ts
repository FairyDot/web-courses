import { CatalogController } from './catalog.controller.js';
import { Module } from '@nestjs/common';
import { CourseService } from './course.service.js';
import { CourseController } from './course.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CourseAccessService } from './course-access.service.js';
import { CourseReviewModule } from '../course-review/course-review.module.js';
import { LearningModule } from '../learning/learning.module.js';

@Module({
  imports: [PrismaModule, LearningModule, CourseReviewModule],
  controllers: [CourseController, CatalogController],
  providers: [CourseService, RolesGuard, CourseAccessService],
  exports: [CourseAccessService],
})
export class CourseModule {}
