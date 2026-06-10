/**
 * 聊天控制器 - 处理AI聊天相关的HTTP请求
 * 接口前缀：/api/chat
 * 功能：初始化聊天会话、AI对话
 */
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { ChatService } from './chat.service';
import { EmotionService } from '../emotion/emotion.service';

@Controller('api/chat')
export class ChatController {
  constructor(
    private readonly chatService: ChatService,
    private readonly emotionService: EmotionService,
  ) {}

  /**
   * 初始化聊天会话
   * GET /api/chat/init?userId=xxx&assistantId=xxx
   * - 获取用户今日情绪记录
   * - 根据情绪类型生成AI助手问候语
   * - 返回助手信息和 greeting消息
   */
  @Get('init')
  async initChat(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('assistantId') assistantId?: string,
  ) {
    const emotion = await this.emotionService.getEmotionByDate(
      userId,
      new Date(),
    );
    const emotionType = emotion?.type;
    const hasEmotion = !!emotion;
    const assistant = this.chatService.getAssistant(assistantId || 'lichun');
    const greeting = this.chatService.generateGreeting(emotionType, hasEmotion);
    const chineseEmotionType = emotionType
      ? this.chatService.getEmotionTypeName(emotionType)
      : undefined;

    return {
      success: true,
      data: {
        emotionType: chineseEmotionType,
        greeting,
        message:
          hasEmotion && emotionType
            ? `检测到用户今日的心情是${chineseEmotionType}，${assistant.name}想对你说：${greeting}`
            : greeting,
      },
    };
  }

  /**
   * AI对话（非流式）
   * POST /api/chat/stream
   * Body: { userId, message, emotionType?, assistantId? }
   */
  @Post('stream')
  async chatStream(
    @Body()
    body: {
      userId: number;
      message: string;
      emotionType?: string;
      assistantId?: string;
    },
  ) {
    const result = await this.chatService.chat(
      body.userId,
      body.message,
      body.emotionType,
      body.assistantId,
    );
    return { success: true, data: { message: result } };
  }
}