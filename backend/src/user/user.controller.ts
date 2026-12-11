import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { Authorization } from '../auth/decorators/authorization.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { UserService } from './user.service.js';
import { UpdateMeDto } from './dto/update-me.dto.js';

@Authorization()
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me/progress')
  progress(@CurrentUser('id') userId: string) {
    return this.userService.progress(userId);
  }

  @Get('me/profile')
  profile(@CurrentUser('id') userId: string) {
    return this.userService.profile(userId);
  }

  @Patch('me')
  updateMe(@CurrentUser('id') userId: string, @Body() dto: UpdateMeDto) {
    return this.userService.updateMe(userId, dto);
  }

  @Post('me/become-author')
  becomeAuthor(@CurrentUser('id') userId: string) {
    return this.userService.becomeAuthor(userId);
  }
}
