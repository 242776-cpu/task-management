import { Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  getAll(@CurrentUser() user: JwtUserPayload) {
    return this.notificationsService.getUserNotifications(user.id, user.role);
  }

  @Patch('read-all')
  markAllAsRead(@CurrentUser() user: JwtUserPayload) {
    return this.notificationsService.markAllAsRead(user.id);
  }

  @Patch(':id/read')
  markAsRead(@Param('id') notificationId: string, @CurrentUser() user: JwtUserPayload) {
    return this.notificationsService.markAsRead(notificationId, user.id);
  }
}
