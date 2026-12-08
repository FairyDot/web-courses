import { ArgumentsHost, Catch, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const errors: Record<string, { status: number; message: string }> = {
      P2025: { status: 404, message: 'Запись не найдена' },
      P2002: {
        status: 409,
        message: JSON.stringify(exception.meta).includes('position')
          ? 'Эта позиция уже занята. Выберите другую позицию.'
          : 'Такая запись уже существует',
      },
      P2003: { status: 409, message: 'Операция нарушает связи данных' },
      P2034: { status: 409, message: 'Данные изменились, повторите запрос' },
    };
    const error = errors[exception.code] ?? {
      status: 500,
      message: 'Не удалось выполнить операцию',
    };
    response.status(error.status).json({
      statusCode: error.status,
      message: error.message,
    });
  }
}
