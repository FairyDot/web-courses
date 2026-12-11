import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { GigaChatToken } from './interfaces/gigachatToken.interface.js';

const TokenSchema = z.object({
  access_token: z.string().min(1),
  expires_at: z.number().positive(),
});
const TokenCountsSchema = z.array(
  z.object({ tokens: z.number().int().nonnegative() }),
);
const CompletionSchema = z.object({
  choices: z
    .array(
      z.object({
        finish_reason: z.string(),
        message: z.object({ content: z.string() }),
      }),
    )
    .min(1),
});

@Injectable()
export class GigaChatService {
  private readonly logger = new Logger(GigaChatService.name);
  private cachedToken?: GigaChatToken;
  private pendingTokenRequest?: Promise<GigaChatToken>;
  private requestQueue: Promise<void> = Promise.resolve();

  constructor(private readonly config: ConfigService) {}

  get contextTokens(): number {
    return this.positiveInteger('GIGACHAT_CONTEXT_TOKENS', 128_000);
  }

  get responseTokens(): number {
    return this.positiveInteger('GIGACHAT_RESPONSE_TOKENS', 8_000);
  }

  get tokenMargin(): number {
    return this.positiveInteger('GIGACHAT_TOKEN_MARGIN', 1_024);
  }

  private positiveInteger(name: string, fallback: number): number {
    const value = Number(this.config.get(name) ?? fallback);
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new ServiceUnavailableException(
        `${name} должен быть положительным целым числом`,
      );
    }
    return value;
  }

  private async requestJson(
    url: string,
    options: RequestInit,
  ): Promise<unknown> {
    const previous = this.requestQueue;
    let release!: () => void;
    this.requestQueue = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;

    try {
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) {
        throw new BadGatewayException(
          `Ошибка GigaChat (HTTP ${response.status})`,
        );
      }
      return (await response.json()) as unknown;
    } catch (error) {
      if (error instanceof BadGatewayException) throw error;
      // Настоящая причина (например, SELF_SIGNED_CERT_IN_CHAIN) лежит в error.cause
      const cause = (error as { cause?: { code?: string; message?: string } })?.cause;
      this.logger.error(
        `Запрос к ${url} не выполнен: ${cause?.code ?? cause?.message ?? String(error)}`,
      );
      throw new BadGatewayException(
        'GigaChat недоступен, истекло время ожидания или получен неверный JSON',
      );
    } finally {
      release();
    }
  }

  async requestAccessToken(): Promise<GigaChatToken> {
    const key =
      this.config.get<string>('GIGACHAT_API') ??
      this.config.get<string>('GIGACHAT_AUTH_KEY');
    if (!key?.trim()) {
      throw new ServiceUnavailableException(
        'Задайте GIGACHAT_API в окружении бэкенда',
      );
    }
    const scope =
      this.config.get<string>('GIGACHAT_SCOPE') ?? 'GIGACHAT_API_PERS';
    const result = await this.requestJson(
      'https://ngw.devices.sberbank.ru:9443/api/v2/oauth',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${key}`,
          RqUID: randomUUID(),
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({ scope }),
      },
    );
    const parsed = TokenSchema.safeParse(result);
    if (!parsed.success)
      throw new BadGatewayException('Некорректный ответ авторизации GigaChat');

    const token = parsed.data;
    const expiresAt =
      token.expires_at < 1_000_000_000_000
        ? token.expires_at * 1000
        : token.expires_at;
    if (expiresAt <= Date.now() + 60_000) {
      throw new BadGatewayException('GigaChat вернул истекающий токен');
    }
    return { access_token: token.access_token, expires_at: expiresAt };
  }

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && this.cachedToken.expires_at > Date.now() + 60_000) {
      return this.cachedToken.access_token;
    }
    if (!this.pendingTokenRequest) {
      this.pendingTokenRequest = this.requestAccessToken()
        .then((token) => {
          this.cachedToken = token;
          return token;
        })
        .finally(() => {
          this.pendingTokenRequest = undefined;
        });
    }
    return (await this.pendingTokenRequest).access_token;
  }

  private async apiRequest(path: string, body: object): Promise<unknown> {
    const model = this.config.get<string>('GIGACHAT_MODEL');
    if (!model?.trim())
      throw new ServiceUnavailableException('Задайте GIGACHAT_MODEL');
    const token = await this.getAccessToken();
    return this.requestJson(`https://api.giga.chat/v1/${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ model, ...body }),
    });
  }

  async sendMessage(
    message: string,
    system: string,
    options: { temperature?: number } = {},
  ): Promise<string> {
    if (!message.trim())
      throw new BadRequestException('Сообщение не должно быть пустым');
    const result = await this.apiRequest('chat/completions', {
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: message },
      ],
      stream: false,
      max_tokens: this.responseTokens,
      ...options,
    });
    const parsed = CompletionSchema.safeParse(result);
    if (!parsed.success)
      throw new BadGatewayException('Некорректный ответ GigaChat');
    const choice = parsed.data.choices[0];
    if (choice.finish_reason !== 'stop' || !choice.message.content.trim()) {
      throw new BadGatewayException(
        'Проверка GigaChat не завершена или ответ обрезан',
      );
    }
    return choice.message.content;
  }

  async countTokens(texts: string[]): Promise<number> {
    if (!texts.length) return 0;
    const result = await this.apiRequest('tokens/count', { input: texts });
    const parsed = TokenCountsSchema.safeParse(result);
    if (!parsed.success || parsed.data.length !== texts.length) {
      throw new BadGatewayException(
        'Некорректный ответ подсчёта токенов GigaChat',
      );
    }
    return parsed.data.reduce((total, item) => total + item.tokens, 0);
  }
}
