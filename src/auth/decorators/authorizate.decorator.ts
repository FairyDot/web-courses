import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { User } from '../../generated/prisma/client.js';
import type { Request } from 'express';

export type AuthorizedUser = Pick<
  User,
  'id' | 'name' | 'email' | 'role' | 'createdAt' | 'updatedAt'
>;

type AuthorizedRequest = Request & {
  user?: User;
};

export const Authorizate = createParamDecorator(
  (data: keyof AuthorizedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<AuthorizedRequest>();
    const user = request.user;

    if (!user) {
      throw new UnauthorizedException('Необходима авторизация');
    }

    const authorizedUser: AuthorizedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return data === undefined ? authorizedUser : authorizedUser[data];
  },
);
