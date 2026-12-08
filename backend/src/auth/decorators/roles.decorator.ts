import { SetMetadata } from '@nestjs/common';
import { Role } from '../../generated/prisma/enums.js';

export const ROLES_KEY = 'roles';

export function Roles(...roles: Role[]) {
  return SetMetadata('roles', roles);
}
