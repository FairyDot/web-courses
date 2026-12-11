import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthorizedUser } from '../interfaces/authorized-user.interface.js';
import type { Request } from 'express';

export type { AuthorizedUser } from '../interfaces/authorized-user.interface.js';

type AuthorizedRequest = Request & { user?: AuthorizedUser };

export const CurrentUser = createParamDecorator(
  (data: keyof AuthorizedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthorizedRequest>();
    const user = request.user;
    if (!user) throw new UnauthorizedException('Необходима авторизация');
    return data === undefined ? user : user[data];
  },
);
