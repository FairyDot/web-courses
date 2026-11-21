import { Controller, Get } from '@nestjs/common';
import { CourseService } from './course.service.js';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly courses: CourseService) {}

  @Get()
  list() {
    return this.courses.catalog();
  }
}
