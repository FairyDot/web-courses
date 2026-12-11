import { Controller, Body, Post, Res, Req, Get } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import type { Request, Response } from 'express';
import { Authorization } from './decorators/authorization.decorator.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { AuthorizedUser } from './decorators/current-user.decorator.js';
import { AuthAttemptLimit } from '../common/rate-limit.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @AuthAttemptLimit()
  @Post('register')
  async register(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: RegisterDto,
  ) {
    return await this.authService.register(res, dto);
  }

  @AuthAttemptLimit()
  @Post('login')
  async login(
    @Res({ passthrough: true }) res: Response,
    @Body() dto: LoginDto,
  ) {
    return await this.authService.login(res, dto);
  }

  @Post('refresh')
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    return await this.authService.refresh(req, res);
  }

  @Post('logout')
  async logout(@Res({ passthrough: true }) res: Response) {
    return await this.authService.logout(res);
  }

  @Authorization()
  @Get(['me', '@me'])
  me(@CurrentUser() user: AuthorizedUser) {
    return user;
  }
}
