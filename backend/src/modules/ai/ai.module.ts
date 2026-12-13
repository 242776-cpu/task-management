import { Module } from '@nestjs/common';
import { TasksModule } from '../tasks/tasks.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { GroqService } from './groq.service';

@Module({
  imports: [TasksModule],
  controllers: [AiController],
  providers: [AiService, GroqService],
  exports: [AiService, GroqService],
})
export class AiModule {}
