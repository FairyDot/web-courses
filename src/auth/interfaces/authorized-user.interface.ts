import type { User } from '../../generated/prisma/client.js';

export type AuthorizedUser = Pick<
  User,
  'id' | 'name' | 'email' | 'role' | 'createdAt' | 'updatedAt'
>;
