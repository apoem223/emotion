/**
 * 情绪服务层 - 处理情绪数据的业务逻辑
 * 功能：情绪记录查询、保存、更新、统计
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Emotion, EmotionType } from './emotion.entity';

@Injectable()
export class EmotionService {
  constructor(
    @InjectRepository(Emotion)
    private emotionRepository: Repository<Emotion>,
  ) {}

  /** 构建日期范围查询条件 */
  private buildDateRange(date: Date, userId?: number) {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const whereClause: Record<string, unknown> = {
      date: Between(startOfDay, endOfDay),
    };
    if (userId) {
      whereClause.userId = userId;
    }
    return whereClause;
  }

  /**
   * 根据日期获取用户情绪记录
   * @param userId 用户ID
   * @param date 查询日期
   * @returns 当日最新的情绪记录（可能为空）
   */
  async getEmotionByDate(userId: number, date: Date): Promise<Emotion | null> {
    return this.emotionRepository.findOne({
      where: {
        userId,
        date: Between(
          new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0),
          new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999),
        ),
      },
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * 保存用户情绪记录
   * @param userId 用户ID
   * @param type 情绪类型（neutral/happy/sad/angry/surprised/fearful/disgusted/contempt）
   * @param date 记录日期，默认当天
   * @returns 新创建的情绪记录
   */
  async saveEmotion(
    userId: number,
    type: EmotionType,
    date: Date = new Date(),
  ): Promise<Emotion> {
    const emotion = this.emotionRepository.create({ userId, type, date });
    return this.emotionRepository.save(emotion);
  }

  /**
   * 更新情绪类型
   * @param emotionId 情绪记录ID
   * @param type 新的情绪类型
   * @returns 更新后的情绪记录
   */
  async updateEmotion(
    emotionId: number,
    type: EmotionType,
  ): Promise<Emotion | null> {
    await this.emotionRepository.update(emotionId, { type });
    return this.emotionRepository.findOne({ where: { id: emotionId } });
  }

  /**
   * 更新情绪记录的心情笔记
   * @param emotionId 情绪记录ID
   * @param note 心情笔记内容
   */
  async updateEmotionNote(emotionId: number, note: string): Promise<void> {
    await this.emotionRepository.update(emotionId, { note });
  }

  /**
   * 根据日期字符串更新情绪字段（图片或笔记）
   * @param dateStr 日期字符串（格式：YYYY-MM-DD）
   * @param field 更新字段名（image 或 note）
   * @param value 更新值
   * @param userId 用户ID（可选）
   */
  async updateEmotionFieldByDate(
    dateStr: string,
    field: 'image' | 'note',
    value: string,
    userId?: number,
  ): Promise<void> {
    const emotion = await this.emotionRepository.findOne({
      where: this.buildDateRange(new Date(dateStr), userId),
      order: { createdAt: 'DESC' },
    });
    if (emotion) {
      await this.emotionRepository.update(emotion.id, { [field]: value });
    }
  }

  /**
   * 获取指定月份的每日情绪汇总
   * 用于日历页面展示整月的情绪分布
   * @param userId 用户ID
   * @param year 年份
   * @param month 月份（1-12）
   * @returns 包含日期、情绪类型、记录次数的数组
   */
  async getEmotionsByMonth(
    userId: number,
    year: number,
    month: number,
  ): Promise<{ date: string; type: string; count: number }[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    const emotions = await this.emotionRepository.find({
      where: {
        userId,
        date: Between(startDate, endDate),
      },
      order: { createdAt: 'DESC' },
    });

    const dateMap = new Map<string, { type: string; count: number }>();

    for (const emotion of emotions) {
      const dateKey = emotion.date.toISOString().split('T')[0];
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, { type: emotion.type, count: 1 });
      } else {
        dateMap.get(dateKey)!.count++;
      }
    }

    const result: { date: string; type: string; count: number }[] = [];
    for (const [date, data] of dateMap) {
      result.push({ date, type: data.type, count: data.count });
    }

    return result;
  }

  /**
   * 获取近N天的情绪统计数据
   * 用于个人页面绘制情绪趋势图表
   * @param userId 用户ID
   * @param days 天数（默认30天）
   * @returns 包含日期和情绪类型的数组
   */
  async getEmotionStats(
    userId: number,
    days: number = 30,
  ): Promise<{ date: string; type: string }[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const emotions = await this.emotionRepository.find({
      where: {
        userId,
        date: Between(startDate, endDate),
      },
      order: { date: 'ASC' },
    });

    return emotions.map((e) => ({
      date: e.date.toISOString().split('T')[0],
      type: e.type,
    }));
  }
}