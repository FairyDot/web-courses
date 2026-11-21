import { CatalogController } from './catalog.controller.js';
import { Module } from '@nestjs/common';
import { CourseService } from './course.service.js';
import { CourseController } from './course.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';

@Module({
  imports: [PrismaModule],
  controllers: [CourseController, CatalogController],
  providers: [CourseService, RolesGuard],
})
export class CourseModule {}
