import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTagDto } from './dto/create-tag.dto.js';
import { UpdateTagDto } from './dto/update-tag.dto.js';

@Injectable()
export class TagService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateTagDto) {
    return this.prisma.tag.create({ data: { name: dto.name.trim() } });
  }

  findAll() {
    return this.prisma.tag.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: string) {
    const tag = await this.prisma.tag.findUnique({ where: { id } });
    if (!tag) throw new NotFoundException('Тег не найден');
    return tag;
  }

  update(id: string, dto: UpdateTagDto) {
    return this.prisma.tag.update({
      where: { id },
      data: { name: dto.name?.trim() },
    });
  }

  async delete(id: string) {
    const tag = await this.prisma.tag.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!tag) throw new NotFoundException('Тег не найден');
    return this.prisma.tag.delete({ where: { id } });
  }
}
