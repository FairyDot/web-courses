import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  ParseArrayPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ExerciseService } from './exercise.service.js';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateExerciseDto } from './dto/create-exercise.dto.js';
import { UpdateExerciseDto } from './dto/update-exercise.dto.js';
import { ExerciseOptionService } from './exercise-options.service.js';
import { ExercisePathGuard } from './guards/exercise-path.guard.js';
import { CreateOptionDto } from './dto/create-option.dto.js';
import { UpdateOptionDto } from './dto/update-option.dto.js';

@UseGuards(ExercisePathGuard)
@Authorization()
@Controller(
  'course/:courseId/module/:moduleId/lesson/:lessonId/lessonBlock/:lessonBlockId/exercise',
)
export class ExerciseController {
  constructor(
    private readonly exerciseService: ExerciseService,
    private readonly exerciseOptionsService: ExerciseOptionService,
  ) {}
  @Roles(Role.USER, Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':id')
  getExerciseById(@Param('id', ParseUUIDPipe) id: string) {
    return this.exerciseService.getExerciseById(id);
  }
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':id/editor')
  getExerciseByIdForEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseService.findForEditor(id, courseId, userId);
  }
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post()
  create(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('lessonBlockId', ParseUUIDPipe) lessonBlockId: string,
    @CurrentUser('id') userId: string,
    @Body() createExerciseDto: CreateExerciseDto,
  ) {
    return this.exerciseService.create(
      courseId,
      moduleId,
      lessonId,
      lessonBlockId,
      userId,
      createExerciseDto,
    );
  }
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('moduleId', ParseUUIDPipe) moduleId: string,
    @Param('lessonId', ParseUUIDPipe) lessonId: string,
    @Param('lessonBlockId', ParseUUIDPipe) lessonBlockId: string,
    @CurrentUser('id') userId: string,
    @Body() updateExerciseDto: UpdateExerciseDto,
  ) {
    return this.exerciseService.update(
      id,
      courseId,
      moduleId,
      lessonId,
      lessonBlockId,
      userId,
      updateExerciseDto,
    );
  }
  @Delete(':id')
  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  delete(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseService.delete(id, courseId, userId);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Post(':exerciseId/exerciseOptions')
  createOption(
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body(
      new ParseArrayPipe({
        items: CreateOptionDto,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    )
    createOptionDto: CreateOptionDto[],
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseOptionsService.saveOptions(
      exerciseId,
      courseId,
      userId,
      createOptionDto,
    );
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Patch(':exerciseId/exerciseOptions/:id')
  updateOption(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Body() updateOptionDto: UpdateOptionDto,
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseOptionsService.update(
      id,
      exerciseId,
      courseId,
      userId,
      updateOptionDto,
    );
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Delete(':exerciseId/exerciseOptions/:id')
  deleteOption(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseOptionsService.delete(id, exerciseId, courseId, userId);
  }
  @Roles(Role.USER, Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':exerciseId/exerciseOptions/:id')
  getOption(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
  ) {
    return this.exerciseOptionsService.findOne(courseId, exerciseId, id);
  }

  @Roles(Role.AUTHOR, Role.ADMIN)
  @UseGuards(RolesGuard)
  @Get(':exerciseId/exerciseOptions/:id/editor')
  getOptionEditor(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('exerciseId', ParseUUIDPipe) exerciseId: string,
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.exerciseOptionsService.findOneEditor(
      courseId,
      exerciseId,
      id,
      userId,
    );
  }
}
