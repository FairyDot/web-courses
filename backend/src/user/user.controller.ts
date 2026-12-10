import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { Authorizate } from '../auth/decorators/authorizate.decorator.js';
import { UserService } from './user.service.js';
import { UpdateMeDto } from './dto/update-me.dto.js';

@Authorization()
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me/progress')
  progress(@Authorizate('id') userId: string) {
    return this.userService.progress(userId);
  }

  @Get('me/profile')
  profile(@Authorizate('id') userId: string) {
    return this.userService.profile(userId);
  }

  @Patch('me')
  updateMe(@Authorizate('id') userId: string, @Body() dto: UpdateMeDto) {
    return this.userService.updateMe(userId, dto);
  }

  @Post('me/become-author')
  becomeAuthor(@Authorizate('id') userId: string) {
    return this.userService.becomeAuthor(userId);
  }
}
