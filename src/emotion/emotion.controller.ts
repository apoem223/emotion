/**
 * 情绪控制器 - 处理情绪相关的HTTP请求
 * 接口前缀：/api/emotions
 */
import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';
import { EmotionService } from './emotion.service';
import { EmotionType } from './emotion.entity';

@Controller('api/emotions')
export class EmotionController {
  constructor(private readonly emotionService: EmotionService) {}

  /**
   * 获取用户今日情绪
   * GET /api/emotions/today?userId=xxx
   */
  @Get('today')
  async getTodayEmotion(@Query('userId', ParseIntPipe) userId: number) {
    const emotion = await this.emotionService.getEmotionByDate(
      userId,
      new Date(),
    );
    return { success: true, data: emotion };
  }

  /**
   * 根据日期获取情绪记录
   * GET /api/emotions/by-date?userId=xxx&date=2024-01-15
   */
  @Get('by-date')
  async getEmotionByDate(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('date') date: string,
  ) {
    const emotion = await this.emotionService.getEmotionByDate(
      userId,
      new Date(date),
    );
    return { success: true, data: emotion };
  }

  /**
   * 获取指定月份的每日情绪汇总
   * GET /api/emotions/month?userId=xxx&year=2024&month=1
   * 用于日历页面展示整月情绪
   */
  @Get('month')
  async getMonthlyEmotions(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('year', ParseIntPipe) year: number,
    @Query('month', ParseIntPipe) month: number,
  ) {
    const emotions = await this.emotionService.getEmotionsByMonth(
      userId,
      year,
      month,
    );
    return { success: true, data: emotions };
  }

  /**
   * 获取近N天情绪统计数据
   * GET /api/emotions/stats?userId=xxx&days=30
   * 用于个人页面情绪趋势图表
   */
  @Get('stats')
  async getEmotionStats(
    @Query('userId', ParseIntPipe) userId: number,
    @Query('days', ParseIntPipe) days?: number,
  ) {
    const stats = await this.emotionService.getEmotionStats(userId, days || 30);
    return { success: true, data: stats };
  }

  /**
   * 保存新的情绪记录
   * POST /api/emotions
   * Body: { userId: number, type: EmotionType }
   */
  @Post()
  async saveEmotion(@Body() body: { userId: number; type: EmotionType }) {
    const emotion = await this.emotionService.saveEmotion(
      body.userId,
      body.type,
    );
    return { success: true, data: emotion };
  }

  /**
   * 更新指定情绪记录的类型
   * PUT /api/emotions/:id
   * Body: { type: EmotionType }
   * 用于用户手动修正AI识别结果
   */
  @Put(':id')
  async updateEmotion(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { type: EmotionType },
  ) {
    const emotion = await this.emotionService.updateEmotion(id, body.type);
    return { success: true, data: emotion };
  }

  /**
   * 上传指定日期的情绪配图
   * POST /api/emotions/date/:date/image
   * 上传文件字段名：file，限制10MB
   */
  @Post('date/:date/image')
  @UseInterceptors(
    FileInterceptor('file', {
      // 配置文件存储：存储到 uploads/emotions 目录
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          const uploadPath = join(__dirname, '..', '..', 'uploads', 'emotions');
          // 自动创建目录（如果不存在）
          if (!existsSync(uploadPath)) {
            mkdirSync(uploadPath, { recursive: true });
          }
          cb(null, uploadPath);
        },
        // 自定义文件名：emotion-{时间戳}-{随机数}.{扩展名}
        filename: (_req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `emotion-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
    }),
  )
  async uploadEmotionImageByDate(
    @Param('date') date: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      return { success: false, message: 'No file uploaded' };
    }
    // 构建访问路径
    const imagePath = `/uploads/emotions/${file.filename}`;
    // 更新对应日期的情绪记录的图片
    await this.emotionService.updateEmotionFieldByDate(date, 'image', imagePath);
    return { success: true, data: { imageUrl: imagePath } };
  }

  /**
   * 更新指定日期的心情笔记
   * PUT /api/emotions/date/:date/note
   * Body: { note: string }
   */
  @Put('date/:date/note')
  async updateEmotionNoteByDate(
    @Param('date') date: string,
    @Body() body: { note: string },
  ) {
    await this.emotionService.updateEmotionFieldByDate(date, 'note', body.note);
    return { success: true, data: { note: body.note } };
  }
}
