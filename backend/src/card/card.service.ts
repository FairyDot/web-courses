import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateCardDto } from './dto/create-card.dto.js';
import { UpdateCardDto } from './dto/update-card.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CardService {
  constructor(private readonly prisma: PrismaService) {}
  async create(createCardDto: CreateCardDto) {
    const { name, content, correctAnswer, type, tagIds } = createCardDto;
    const card = await this.prisma.card.create({
      data: {
        name,
        content,
        correctAnswer,
        type,
        TagId: { connect: (tagIds ?? []).map((id) => ({ id })) },
      },
    });
    if (!card) throw new BadRequestException('Не удалось создать карточку');
    return card;
  }

  async findAll() {
    return await this.prisma.card.findMany({
      orderBy: { name: 'asc' },
      include: { TagId: { select: { id: true, name: true } } },
    });
  }

  async findOne(id: string) {
    const card = await this.prisma.card.findUnique({ where: { id } });
    if (!card) throw new BadRequestException('Карточка не найдена');
    return card;
  }

  async update(id: string, updateCardDto: UpdateCardDto) {
    const { name, content, correctAnswer, type, tagIds } = updateCardDto;
    const card = await this.findOne(id);
    if (!card) throw new BadRequestException('Карточка не найдена');
    return await this.prisma.card.update({
      where: { id },
      data: {
        name,
        content,
        correctAnswer,
        type,
        TagId: tagIds === undefined ? undefined : { set: tagIds.map((id) => ({ id })) },
      },
    });
  }

  async remove(id: string) {
    const card = await this.findOne(id);
    if (!card) throw new BadRequestException('Карточка не найдена');
    return await this.prisma.card.delete({ where: { id } });
  }
  async checkAnswer(id: string, userAnswer: string) {
    const card = await this.findOne(id);
    if (!card) throw new BadRequestException('Карточка не найдена');
    if (!userAnswer) throw new BadRequestException('Поле не может быть пустым');
    const isValid: boolean = card.correctAnswer === userAnswer;
    if (!isValid) throw new BadRequestException('Неверный ответ');
    return isValid;
  }
  async validCardUpdate(id: string) {
    const card = await this.findOne(id);
    if (!card) throw new BadRequestException('Карточка не найдена');
    return this.prisma.card.update({
      where: { id },
      data: { Tries_count: card.Tries_count + 1 },
    });
  }
}
