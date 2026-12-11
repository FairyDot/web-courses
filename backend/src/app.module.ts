import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule } from '@nestjs/config';
import { LessonModule } from './lesson/lesson.module.js';
import { ExerciseModule } from './exercise/exercise.module.js';
import { AttemptModule } from './attempt/attempt.module.js';
import { CourseModule } from './course/course.module.js';
import { UserModule } from './user/user.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CourseModuleModule } from './course-module/course-module.module.js';
import { CardModule } from './card/card.module.js';
import { LessonBlockModule } from './lesson-block/lesson-block.module.js';
import { TagModule } from './tag/tag.module.js';
import { LearningModule } from './learning/learning.module.js';
import { ReviewModule } from './review/review.module.js';
import { CourseReviewModule } from './course-review/course-review.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { rateLimitOptions } from './common/rate-limit.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot(rateLimitOptions),
    PrismaModule,
    LessonModule,
    LessonBlockModule,
    TagModule,
    ExerciseModule,
    AttemptModule,
    CourseModule,
    AuthModule,
    UserModule,
    CourseModuleModule,
    CardModule,
    LearningModule,
    ReviewModule,
    CourseReviewModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
