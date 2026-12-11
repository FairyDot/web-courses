import { Throttle, type ThrottlerModuleOptions } from '@nestjs/throttler';

const MINUTE = 60_000;

// Лимиты считаются по IP. За nginx настоящий IP берётся из X-Forwarded-For
// (см. trust proxy в main.ts), иначе все пользователи делили бы один лимит.
export const rateLimitOptions: ThrottlerModuleOptions = {
  // Общий потолок для любого запроса: обычной работе хватает с запасом
  // (редактор опрашивает статус курса раз в 5 секунд), а скрипт упрётся.
  throttlers: [{ name: 'default', ttl: MINUTE, limit: 300 }],
  errorMessage: 'Слишком много запросов. Подождите минуту и попробуйте снова.',
};

// Вход и регистрация: защита от перебора паролей и массовой регистрации.
export const AuthAttemptLimit = () =>
  Throttle({ default: { ttl: MINUTE, limit: 5 } });

// Отправка курса на проверку тратит токены GigaChat.
export const CourseSubmitLimit = () =>
  Throttle({ default: { ttl: 10 * MINUTE, limit: 5 } });
