import { PartialType } from '@nestjs/mapped-types';
import { CreateCourseModuleDto } from './create-course-module.dto.js';

export class UpdateCourseModuleDto extends PartialType(CreateCourseModuleDto, {
  skipNullProperties: false,
}) {}
