import { Module } from '@nestjs/common';
import { CourseModuleService } from './course-module.service.js';
import { CourseModuleController } from './course-module.controller.js';
import { CourseModule } from '../course/course.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';

@Module({
  controllers: [CourseModuleController],
  providers: [CourseModuleService],
  imports: [CourseModule, PrismaModule],
})
export class CourseModuleModule {}
