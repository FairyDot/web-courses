import { Controller, Get } from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { UserService } from './user.service.js';

@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Authorization()
  @Get('me/progress')
  progress(@Authorizate('id') userId: string) {
        return this.userService.progress(userId);
  }
}
