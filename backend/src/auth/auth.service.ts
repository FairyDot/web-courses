import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UserService } from '../user/user.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RegisterRequest } from './dto/register.dto.js';
import { hash, verify } from 'argon2';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { isJwtPayload } from './interfaces/jwt.interface.js';
import type { AuthorizedUser } from './interfaces/authorized-user.interface.js';
import { LoginRequest } from './dto/login.dto.js';
import type { CookieOptions, Request, Response } from 'express';
import { isDev } from '../utils/is-dev.util.js';
import ms, { type StringValue } from 'ms';
@Injectable()
export class AuthService {
  private readonly JWT_ACCESS_TOKEN_TTL: number;
  private readonly JWT_REFRESH_TOKEN_TTL: number;

  private readonly COOKIE_DOMAIN: string | undefined;
  constructor(
    private readonly userService: UserService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly jwtService: JwtService,
  ) {
    this.JWT_ACCESS_TOKEN_TTL = this.getTokenLifetime('JWT_ACCESS_TOKEN_TTL');
    this.JWT_REFRESH_TOKEN_TTL = this.getTokenLifetime('JWT_REFRESH_TOKEN_TTL');
    const domain = config.get<string>('COOKIE_DOMAIN');
    this.COOKIE_DOMAIN =
      domain === 'localhost' ? undefined : domain || undefined;
  }

  private getTokenLifetime(key: string): number {
    const duration = this.config.getOrThrow<StringValue>(key);
    const milliseconds = ms(duration);
    if (!Number.isFinite(milliseconds) || milliseconds < 1000) {
      throw new Error(key + ' должен задавать срок не менее одной секунды');
    }
    return Math.floor(milliseconds / 1000);
  }

  async register(res: Response, dto: RegisterRequest) {
    const { name, email, password } = dto;
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) throw new ConflictException('Такой пользователь уже существует');
    const passwordHash = await hash(password);

    const newUser = await this.prisma.user.create({
      data: { name, email, passwordHash },
    });
    return this.auth(res, newUser.id);
  }

  private auth(res: Response, id: string) {
    const { accessToken, refreshToken } = this.generateTokens(id);
    res.cookie('refreshToken', refreshToken, {
      ...this.getCookieOptions(),
      maxAge: this.JWT_REFRESH_TOKEN_TTL * 1000,
    });

    return accessToken;
  }

  private generateTokens(id: string) {
    const accessToken = this.jwtService.sign(
      { id, tokenType: 'access' },
      {
        expiresIn: this.JWT_ACCESS_TOKEN_TTL,
      },
    );
    const refreshToken = this.jwtService.sign(
      { id, tokenType: 'refresh' },
      {
        expiresIn: this.JWT_REFRESH_TOKEN_TTL,
      },
    );
    return { accessToken, refreshToken };
  }

  async login(res: Response, dto: LoginRequest) {
    const { email, password } = dto;
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, passwordHash: true },
    });
    if (!user) throw new NotFoundException('Пользователь не найден');

    const isValidPassword = await verify(user.passwordHash, password);
    if (!isValidPassword) {
      throw new NotFoundException('Пользователь не найден');
    }

    return this.auth(res, user.id);
  }

  async logout(res: Response) {
    res.clearCookie('refreshToken', this.getCookieOptions());
    return true;
  }

  async validate(id: string): Promise<AuthorizedUser> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!user) throw new UnauthorizedException('Пользователь не найден');
    return user;
  }

  async refresh(req: Request, res: Response) {
    const refreshToken: unknown = req.cookies?.['refreshToken'];
    if (typeof refreshToken !== 'string' || !refreshToken) {
      throw new UnauthorizedException('Недействительный refresh-токен');
    }

    let payload: unknown;
    try {
      payload = await this.jwtService.verifyAsync(refreshToken);
    } catch {
      throw new UnauthorizedException(
        'Недействительный или истёкший refresh-токен',
      );
    }
    if (!isJwtPayload(payload, 'refresh')) {
      throw new UnauthorizedException('Недействительный refresh-токен');
    }

    const user = await this.validate(payload.id);
    return this.auth(res, user.id);
  }

  private getCookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      domain: this.COOKIE_DOMAIN,
      path: '/',
      secure: !isDev(this.config),
      sameSite: 'lax',
    };
  }
}
