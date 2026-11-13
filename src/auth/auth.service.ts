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
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { JwtPayload } from './interfaces/jwt.interface.js';
import { LoginRequest } from './dto/login.dto.js';
import type { Request, Response } from 'express';
import { isDev } from '../utils/is-dev.util.js';
type TokenLifetime = NonNullable<JwtSignOptions['expiresIn']>;
@Injectable()
export class AuthService {
  private readonly JWT_ACCESS_TOKEN_TTL: TokenLifetime;
  private readonly JWT_REFRESH_TOKEN_TTL: TokenLifetime;

  private readonly COOKIE_DOMAIN: string;
  constructor(
    private readonly userService: UserService,
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    private readonly jwtService: JwtService,
  ) {
    this.JWT_ACCESS_TOKEN_TTL = config.getOrThrow<TokenLifetime>(
      'JWT_ACCESS_TOKEN_TTL',
    );
    this.JWT_REFRESH_TOKEN_TTL = config.getOrThrow<TokenLifetime>(
      'JWT_REFRESH_TOKEN_TTL',
    );
    this.COOKIE_DOMAIN = config.getOrThrow<string>('COOKIE_DOMAIN');
  }
  async register(res: Response, dto: RegisterRequest) {
    const { name, email, password } = dto;
    const passwordHash = await hash(password);
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (user) throw new ConflictException('Такой пользователь уже существует');

    const newUser = await this.prisma.user.create({
      data: { name, email, passwordHash },
    });
    return this.auth(res, newUser.id);
  }

  private auth(res: Response, id: string) {
    const { accessToken, refreshToken } = this.generateTokens(id);
    this.setCookie(res, refreshToken, new Date(Date.now() + 60 * 60 * 24 * 7));

    return accessToken;
  }

  private generateTokens(id: string) {
    const payload: JwtPayload = { id };

    const accessToken = this.jwtService.sign(payload, {
      expiresIn: this.JWT_ACCESS_TOKEN_TTL,
    });
    const refreshToken = this.jwtService.sign(payload, {
      expiresIn: this.JWT_REFRESH_TOKEN_TTL,
    });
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
    this.setCookie(res, 'refreshToken', new Date(0));
    return true;
  }

  async validate(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Пользователь не найден');
    return user;
  }
  async refresh(req: Request, res: Response) {
    const refreshToken = req.cookies['refreshToken'];
    if (!refreshToken)
      throw new UnauthorizedException('Недействительный refresh-токен');

    const payload: JwtPayload = await this.jwtService.verifyAsync(refreshToken);
    if (payload) {
      const user = await this.prisma.user.findUnique({
        where: { id: payload.id },
        select: { id: true },
      });

      if (!user) throw new NotFoundException('Пользователь не найден');
      return this.auth(res, user.id);
    }
  }

  private setCookie(res: Response, value: string, expires: Date) {
    res.cookie('refreshToken', value, {
      httpOnly: true,
      domain: this.COOKIE_DOMAIN,
      expires,
      secure: !isDev(this.config),
      sameSite: isDev(this.config) ? 'none' : 'lax',
    });
  }
}
