import {
  BadRequestException,
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator.js';
import { Role } from '../../generated/prisma/enums.js';
import { AuthorizedUser } from '../interfaces/authorized-user.interface.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}
  canActivate(ctx: ExecutionContext): boolean {
    const allowedRoles = this.reflector.get<Role[]>(
      ROLES_KEY,
      ctx.getHandler(),
    );
    const request = ctx.switchToHttp().getRequest<{ user?: AuthorizedUser }>();
    if (!request.user || !allowedRoles) return false;
    return allowedRoles.includes(request.user.role);
  }
}
