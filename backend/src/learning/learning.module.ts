import { Module } from '@nestjs/common';
import { ActivityService } from './activity.service.js';
import { AchievementService } from './achievement.service.js';
import { LearningService } from './learning.service.js';
import { TagStatService } from './tag-stat.service.js';

@Module({
  providers: [ActivityService, AchievementService, LearningService, TagStatService],
  exports: [ActivityService, AchievementService, LearningService, TagStatService],
})
export class LearningModule {}
