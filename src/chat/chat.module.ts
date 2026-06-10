import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { EmotionModule } from '../emotion/emotion.module';

@Module({
  imports: [EmotionModule],
  providers: [ChatService],
  controllers: [ChatController],
})
export class ChatModule {}
