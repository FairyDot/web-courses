import { Module } from '@nestjs/common';
import { CourseService } from './course.service.js';
import { CourseController } from './course.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [CourseController],
  providers: [CourseService, RolesGuard],
})
export class CourseModule {}
