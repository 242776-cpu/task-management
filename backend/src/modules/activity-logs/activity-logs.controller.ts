import { Controller, Get, Query } from '@nestjs/common';
import { Roles } from '../../common/decorators/roles.decorator';
import { ActivityLogsService } from './activity-logs.service';

@Controller('activity-logs')
@Roles('SUPER_ADMIN', 'ADMIN')
export class ActivityLogsController {
  constructor(private readonly activityLogs: ActivityLogsService) {}

  @Get()
  findRecent(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.activityLogs.findRecent(Number(page) || 1, Number(limit) || 50);
  }
}
