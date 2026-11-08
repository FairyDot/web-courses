import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ExerciseService {
  constructor(private readonly prisma: PrismaService) {}

  async getExerciseById(id: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        description: true,
        type: true,
        hint: true,
        exerciseOptions: {
          orderBy: { position: 'asc' },
          select: {
            id: true,
            option: true,
            position: true,
          },
        },
        tags: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!exercise) throw new NotFoundException('Задание не найдено');
    return exercise;
  }

  async checkAnswer(id: string, option_id: string): Promise<boolean> {
    const exercise = await this.prisma.exercise.findUnique({ where: { id } });
    if (!exercise) throw new NotFoundException('Задание не найдено');
    if (exercise.type === 'SINGLE_CHOICE') {
      const selectedOption = await this.prisma.exerciseOption.findFirst({
        where: { id: option_id, exerciseId: id },
        select: {
          id: true,
          isValid: true,
        },
      });

      if (!selectedOption)
        throw new BadRequestException(
          'Вариант ответа не найден или не принадлежит заданию',
        );
      return selectedOption.isValid;
    }
    throw new BadRequestException('Данный тип заданий еще не поддерживается');
  }
}
