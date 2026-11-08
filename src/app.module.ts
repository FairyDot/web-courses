import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ConfigModule } from '@nestjs/config';
import { LessonModule } from './lesson/lesson.module.js';
import { ExerciseModule } from './exercise/exercise.module.js';
import { AttemptModule } from './attempt/attempt.module.js';

@Module({
  imports: [ConfigModule.forRoot({isGlobal: true}), PrismaModule, LessonModule, ExerciseModule, AttemptModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
