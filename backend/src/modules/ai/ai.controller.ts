import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { CurrentUser, JwtUserPayload } from '../../common/decorators/current-user.decorator';
import { AiService } from './ai.service';
import {
  AiChatRequestDto,
  ProgressSummaryQueryDto,
  TaskPriorityRequestDto,
} from './dto/ai.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('task-priority')
  @HttpCode(HttpStatus.OK)
  getTaskPriority(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: TaskPriorityRequestDto,
  ) {
    return this.aiService.getTaskPriorityRecommendations(user, dto);
  }

  @Get('progress-summary')
  getProgressSummary(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ProgressSummaryQueryDto,
  ) {
    return this.aiService.getProgressSummary(user, query);
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  chat(@CurrentUser() user: JwtUserPayload, @Body() dto: AiChatRequestDto) {
    return this.aiService.chat(user, dto);
  }
}
