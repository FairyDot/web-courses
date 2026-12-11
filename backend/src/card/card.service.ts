import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateCardDto } from './dto/create-card.dto.js';
import { UpdateCardDto } from './dto/update-card.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CardService {
  constructor(private readonly prisma: PrismaService) {}

  async create(createCardDto: CreateCardDto) {
    const { name, content, correctAnswer, type, tagIds } = createCardDto;
    return this.prisma.card.create({
      data: {
        name,
        content,
        correctAnswer,
        type,
        tags: { connect: (tagIds ?? []).map((id) => ({ id })) },
      },
    });
  }

  async findAll() {
    return this.prisma.card.findMany({
      orderBy: { name: 'asc' },
      include: { tags: { select: { id: true, name: true } } },
    });
  }

  async findOne(id: string) {
    const card = await this.prisma.card.findUnique({ where: { id } });
    if (!card) throw new NotFoundException('Карточка не найдена');
    return card;
  }

  async update(id: string, updateCardDto: UpdateCardDto) {
    const { name, content, correctAnswer, type, tagIds } = updateCardDto;
    await this.findOne(id);
    return this.prisma.card.update({
      where: { id },
      data: {
        name,
        content,
        correctAnswer,
        type,
        tags: tagIds === undefined ? undefined : { set: tagIds.map((id) => ({ id })) },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.card.delete({ where: { id } });
  }
}
