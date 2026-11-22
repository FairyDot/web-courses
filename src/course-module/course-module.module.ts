import { Module } from '@nestjs/common';
import { CourseModuleService } from './course-module.service.js';
import { CourseModuleController } from './course-module.controller.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Module({
  controllers: [CourseModuleController],
  providers: [CourseModuleService, PrismaService],
})
export class CourseModuleModule {}
