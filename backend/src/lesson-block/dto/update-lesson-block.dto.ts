import { PartialType } from '@nestjs/mapped-types';
import { CreateLessonBlockDto } from './create-lesson-block.dto.js';

export class UpdateLessonBlockDto extends PartialType(CreateLessonBlockDto, { skipNullProperties: false }) {}
