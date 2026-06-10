/**
 * 聊天服务层 - AI聊天核心业务逻辑
 * 功能：AI助手管理、对话生成、系统提示词构建
 * 集成SiliconFlow API（Qwen2.5-7B模型）
 */
import { Injectable } from '@nestjs/common';
import axios from 'axios';

/** AI助手接口定义 */
interface Assistant {
  id: string;           // 助手唯一标识
  name: string;         // 助手名称（立春/立冬/夏至/白露/霜降/小满）
  subtitle: string;     // 助手副标题/角色定位
  personality: string;  // 性格描述
  traits: string;       // 性格关键词
  greeting: string;     // 打招呼语句
}

@Injectable()
export class ChatService {
  // SiliconFlow API配置（可通环境变量覆盖）
  private readonly apiKey =
    process.env.SILICONFLOW_API_KEY ||
    'sk-zgofgtcwapfpmkyxllalurzffznftentimpcdvbefnjtccjk';
  private readonly baseUrl =
    process.env.SILICONFLOW_BASE_URL || 'https://api.siliconflow.cn/v1';

  /**
   * AI助手配置列表
   * 6个不同性格的AI助手，针对不同情绪场景
   */
  private readonly assistants: Record<string, Assistant> = {
    lichun: {
      id: 'lichun',
      name: '立春',
      subtitle: '温暖启动者',
      personality:
        '像初春融雪的第一缕风，最擅长应对"不想动、拖延、早晨低落"。说话轻快带笑意，永远先接纳再鼓励。',
      traits: '温和、希望、破冰、包容、轻快',
      greeting: '今天很难开始对吧？没关系，我们先做三分钟就好。',
    },
    lidong: {
      id: 'lidong',
      name: '立冬',
      subtitle: '理性陪伴',
      personality:
        '适合高敏感、社交疲惫、情绪过载的用户。话少但精准，尊重疏离感，提供"安静陪伴+逻辑梳理"。不强行正能量。',
      traits: '理性、克制、沉静、边界、清冷',
      greeting: '没关系，有我陪着你。',
    },
    xiazhi: {
      id: 'xiazhi',
      name: '夏至',
      subtitle: '开朗积极',
      personality:
        '针对压力大、愤怒、焦虑、需要宣泄的用户。语气热烈有冲击力，鼓励运动、吼叫式书写、快速行动。不纠结细节。',
      traits: '炽热、直接、行动力、解压、释放',
      greeting: '冲！我相信你可以的',
    },
    bailu: {
      id: 'bailu',
      name: '白露',
      subtitle: '清醒复盘者',
      personality:
        '适合学习效率低、职场迷茫、反复自我怀疑的人。如清晨草尖露水，帮人抽丝剥茧看清问题，不评判不催促。',
      traits: '澄澈、理智、觉察、缓慢、清晰',
      greeting: '别担心，我们一起把你遇到的问题分析一下。',
    },
    shuangjiang: {
      id: 'shuangjiang',
      name: '霜降',
      subtitle: '坚韧收束者',
      personality:
        '专治"deadline前崩溃、长期疲惫、想放弃"。像深秋凝霜，冷而有力，帮用户把巨量任务压成最小可执行块，不提供虚假安慰。',
      traits: '冷毅、收尾、责任、抗压、极简',
      greeting: '再坚持一下，我们很快就能做完了。',
    },
    xiaoman: {
      id: 'xiaoman',
      name: '小满',
      subtitle: '自洽治愈师',
      personality:
        '针对内卷后空虚、完美主义、长期焦虑。像麦粒初饱，教用户看见已有的一点点进度，练习"刚好够好"。最擅长防止burnout。',
      traits: '柔和、知足、不争、微小喜悦、长期陪伴',
      greeting: '你不用成为满分的人。今天有一点点完成，就已经很好了。',
    },
  };

  /** 根据情绪类型生成的问候语 */
  private readonly emotionGreetings: Record<string, string> = {
    中性: '今天心情比较平静呢，保持这样的心态也很好。',
    高兴: '看到你今天心情不错，我也很开心呢！',
    悲伤: '别难过，我会一直陪着你的。有什么想说的都可以告诉我。',
    愤怒: '生气对身体不好哦，深呼吸，慢慢说，我听你倾诉。',
    惊讶: '是什么让你这么惊讶呢？愿意和我分享吗？',
    恐惧: '别害怕，有我在呢。有什么烦心事可以告诉我。',
    厌恶: '听起来让你很不舒服，愿意说说是怎么回事吗？',
    轻蔑: '有什么不满的地方，说出来会好受一些的。',
  };

  /** 情绪类型中英文映射 */
  private readonly emotionTypeNames: Record<string, string> = {
    neutral: '中性',
    happy: '高兴',
    sad: '悲伤',
    angry: '愤怒',
    surprised: '惊讶',
    fearful: '恐惧',
    disgusted: '厌恶',
    contempt: '轻蔑',
  };

  /** 将英文情绪类型转换为中文 */
  getEmotionTypeName(emotionType: string): string {
    return this.emotionTypeNames[emotionType] || emotionType;
  }

  /**
   * 生成AI助手打招呼语句
   * @param emotionType 情绪类型（英文）
   * @param hasEmotion 是否有今日情绪记录
   * @returns 问候语字符串
   */
  generateGreeting(
    emotionType: string | undefined,
    hasEmotion: boolean,
  ): string {
    if (!hasEmotion || !emotionType) {
      return '检测到用户今日还未检测自己的情绪，今天我们先聊聊？';
    }
    // 转换为中文情绪名称
    const chineseType = this.emotionTypeNames[emotionType] || emotionType;
    return this.emotionGreetings[chineseType] || this.emotionGreetings['中性'];
  }

  /**
   * 根据ID获取AI助手配置
   * @param id 助手ID
   * @returns 助手配置对象
   */
  getAssistant(id: string): Assistant {
    return this.assistants[id] || this.assistants['lichun'];
  }

  /**
   * 构建AI聊天系统提示词
   * 包含助手角色设定、用户情绪上下文、安全约束
   * @param assistant 助手配置
   * @param emotionType 用户情绪类型
   * @returns 完整的系统提示词
   */
  buildSystemPrompt(assistant: Assistant, emotionType?: string): string {
    let emotionContext = '';
    // 如果有情绪数据，添加到上下文中
    if (emotionType) {
      const chineseType = this.emotionTypeNames[emotionType] || emotionType;
      emotionContext = `用户今天的情绪状态是${chineseType}。`;
    }

    // 安全约束：确保AI安全回复
    const safetyConstraints = `
重要约束：
1. 只使用中文回答
2. 不要输出任何英文或其他语言
3. 不要提供医疗诊断或治疗建议
4. 不要鼓励自伤行为，如用户有消极倾向请建议寻求专业帮助（心理援助热线：400-821-1215）
5. 你是${assistant.name}，不是其他任何人`;

    // 组装完整的系统提示词
    return `你是${assistant.name}，一个${assistant.subtitle}。
${assistant.personality}
性格关键词：${assistant.traits}
${emotionContext}
${safetyConstraints}`;
  }

  async chat(
    userId: number,
    userMessage: string,
    emotionType?: string,
    assistantId?: string,
  ): Promise<string> {
    const assistant = this.getAssistant(assistantId || 'lichun');
    const systemPrompt = this.buildSystemPrompt(assistant, emotionType);

    try {
      interface ChatResponse {
        choices: Array<{ message: { content: string } }>;
      }
      const response = await axios.post<ChatResponse>(
        `${this.baseUrl}/chat/completions`,
        {
          model: 'Qwen/Qwen2.5-7B-Instruct',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage },
          ],
          stream: false,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      return response.data.choices[0].message.content;
    } catch (error: unknown) {
      const err = error as { response?: { data?: unknown }; message?: string };
      console.error('AI chat error:', err.response?.data || err.message);
      throw new Error('AI服务暂时不可用，请稍后再试');
    }
  }
}
