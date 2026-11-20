import { isUUID } from 'class-validator';

export interface JwtPayload {
  id: string;
  tokenType: 'access' | 'refresh';
}

export function isJwtPayload(
  payload: unknown,
  tokenType: JwtPayload['tokenType'],
): payload is JwtPayload {
  if (typeof payload !== 'object' || payload === null) return false;
  return (
    'id' in payload &&
    typeof payload.id === 'string' &&
    isUUID(payload.id) &&
    'tokenType' in payload &&
    payload.tokenType === tokenType
  );
}
