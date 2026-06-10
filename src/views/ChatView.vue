<template>
  <div class="chat-page">
    <!-- 背景装饰 -->
    <div class="bg-decor">
      <div class="bg-circle c1"></div>
      <div class="bg-circle c2"></div>
    </div>

    <!-- 聊天头部 -->
    <div class="chat-header">
      <div class="header-avatar" :style="{ background: currentAssistant.color }">
        <span class="avatar-text">{{ currentAssistant.name.slice(0, 1) }}</span>
      </div>
      <div class="chat-info">
        <h3>💫AI助手{{ currentAssistant.name }}</h3>
        <p class="chat-status">✨ {{ currentAssistant.subtitle }}</p>
      </div>
      <div class="assistant-selector">
        <button class="btn-change-assistant" @click="showAssistantPicker = true">
          🔄 更换助手
        </button>
        <div v-if="showAssistantPicker" class="assistant-picker-popup">
          <div class="picker-header">
            <span>选择聊天助手</span>
            <button class="btn-close-picker" @click="showAssistantPicker = false">✕</button>
          </div>
          <div class="assistant-list">
            <div
              v-for="assistant in assistants"
              :key="assistant.id"
              class="assistant-item"
              :class="{ active: currentAssistant.id === assistant.id }"
              @click="selectAssistant(assistant)"
            >
              <div class="assistant-avatar-small" :style="{ background: assistant.color }">
                {{ assistant.name.slice(0, 1) }}
              </div>
              <div class="assistant-item-text">
                <div class="assistant-name">{{ assistant.name }}</div>
                <div class="assistant-desc">{{ assistant.subtitle }}</div>
              </div>
            </div>
          </div>
        </div>
        <div v-if="showAssistantPicker" class="picker-overlay" @click="showAssistantPicker = false"></div>
      </div>
    </div>

    <!-- 聊天区域 -->
    <div class="chat-area">
      <div class="chat-messages" ref="messagesContainer">
        <div
          v-for="(msg, index) in messages"
          :key="index"
          class="message-row"
          :class="{ 'message-user': msg.role === 'user' }"
        >
          <div class="message-bubble" :class="{ 'bubble-user': msg.role === 'user', 'bubble-ai': msg.role === 'ai' }">
            <span v-if="msg.role === 'ai'" class="bubble-avatar" :style="{ background: currentAssistant.color }">{{ currentAssistant.name.slice(0, 1) }}</span>
            <div class="bubble-content" v-html="escapeHtml(msg.content)"></div>
          </div>
        </div>
        <div v-if="isTyping" class="message-row message-ai">
          <div class="message-bubble bubble-ai typing-bubble">
            <span class="bubble-avatar" :style="{ background: currentAssistant.color }">{{ currentAssistant.name.slice(0, 1) }}</span>
            <div class="typing-dots">
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
              <span class="typing-dot"></span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="chat-input-container">
      <input
        v-model="inputMessage"
        type="text"
        class="chat-input-native"
        placeholder="输入消息..."
        @keyup.enter="sendMessage"
      />
      <button class="btn-send" @click="sendMessage">发送</button>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 聊天页面模块 - AI 助手对话功能
 *
 * 核心功能：
 * 1. 支持6个不同性格的 AI 助手（立春、立冬、夏至、白露、霜降、小满）
 * 2. 聊天消息的发送与接收
 * 3. 根据用户当前情绪状态定制 AI 回复风格
 * 4. 本地持久化聊天记录（按用户ID+助手ID+日期存储）
 * 5. 切换助手时自动开启新对话
 */

import { ref, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import api from '../utils/api'
import { useAuthStore } from '../stores/auth'
import { saveChatHistory, loadChatHistory } from '../utils/chatStorage'

/** 聊天消息结构 */
interface Message {
  role: 'ai' | 'user'
  content: string
}

/** AI 助手数据结构 */
interface Assistant {
  id: string
  name: string
  subtitle: string
  description: string
  color: string
}

const authStore = useAuthStore()

// ========== 状态变量 ==========
const messages = ref<Message[]>([]) // 聊天消息列表
const inputMessage = ref('')                  // 输入框文本
const isTyping = ref(false)                   // AI 是否正在输入（显示打字动画）
const messagesContainer = ref<HTMLElement | null>(null) // 消息列表 DOM 引用（用于滚动到底部）
const showAssistantPicker = ref(false)        // 是否显示助手选择弹窗

// ========== 情绪类型映射（中文 → 英文） ==========
/** 将后端返回的中文情绪类型转换为英文标识 */
const emotionTypeToEnglish: Record<string, string> = {
  '中性': 'neutral',
  '高兴': 'happy',
  '悲伤': 'sad',
  '愤怒': 'angry',
  '惊讶': 'surprised',
  '恐惧': 'fearful',
  '厌恶': 'disgusted',
  '轻蔑': 'contempt',
}

/** 当前情绪类型（英文标识），用于发送给后端 */
const currentEmotionType = ref('neutral')
const currentEmotionTypeDisplay = ref('中性')

// ========== AI 助手列表定义 ==========
/**
 * 6个 AI 助手，各自拥有不同的性格和擅长场景
 * - 立春：轻快鼓励型，适合情绪低落
 * - 立冬：安静陪伴型，适合社交疲惫
 * - 夏至：热烈行动型，适合焦虑宣泄
 * - 白露：逻辑梳理型，适合职场迷茫
 * - 霜降：冷静务实型，适合 deadline 崩溃
 * - 小满：温和接纳型，适合完美主义焦虑
 */
const assistants: Assistant[] = [
  {
    id: 'lichun',
    name: '立春',
    subtitle: '我在这里陪着你',
    description: '像初春融雪的第一缕风，最擅长应对"不想动、拖延、早晨低落"。说话轻快带笑意，永远先接纳再鼓励。',
    color: '#FFB6C1',
  },
  {
    id: 'lidong',
    name: '立冬',
    subtitle: '社交能量耗完了？没关系，不说话也可以',
    description: '适合高敏感、社交疲惫、情绪过载的用户。话少但精准，尊重疏离感，提供"安静陪伴+逻辑梳理"。不强行正能量。',
    color: '#B0C4DE',
  },
  {
    id: 'xiazhi',
    name: '夏至',
    subtitle: '欢迎来找我玩',
    description: '针对压力大、愤怒、焦虑、需要宣泄的用户。语气热烈有冲击力，鼓励运动、吼叫式书写、快速行动。不纠结细节。',
    color: '#FFA500',
  },
  {
    id: 'bailu',
    name: '白露',
    subtitle: '请相信自己',
    description: '适合学习效率低、职场迷茫、反复自我怀疑的人。如清晨草尖露水，帮人抽丝剥茧看清问题，不评判不催促。',
    color: '#87CEEB',
  },
  {
    id: 'shuangjiang',
    name: '霜降',
    subtitle: '没关系，我们慢慢做',
    description: '专治"deadline前崩溃、长期疲惫、想放弃"。像深秋凝霜，冷而有力，帮用户把巨量任务压成最小可执行块，不提供虚假安慰。',
    color: '#DDA0DD',
  },
  {
    id: 'xiaoman',
    name: '小满',
    subtitle: '走到这里，你已经够好了',
    description: '针对内卷后空虚、完美主义、长期焦虑。像麦粒初饱，教用户看见已有的一点点进度，练习"刚好够好"。最擅长防止burnout。',
    color: '#98FB98',
  },
]

/** 当前选中的 AI 助手（默认为立春） */
const currentAssistant = ref<Assistant>(assistants[0]!)

// ========== 助手选择 ==========

/**
 * 选择切换 AI 助手
 * @param assistant - 被选中的助手对象
 *
 * 逻辑：如果已有对话记录，弹出确认框（清空现有对话）；否则直接切换
 */
const selectAssistant = (assistant: Assistant) => {
  if (messages.value.length > 1) {
    ElMessageBox.confirm('切换助手将开启新对话，当前对话记录将被清空。是否继续？', '切换助手', {
      confirmButtonText: '确定切换',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      // 清除当前助手的本地聊天记录
      if (authStore.user?.id) {
        const { clearChatHistory } = await import('../utils/chatStorage')
        clearChatHistory(authStore.user.id, currentAssistant.value.id)
      }
      messages.value = []
      currentAssistant.value = assistant
      showAssistantPicker.value = false
      await initChat()
    }).catch(() => {})
  } else {
    messages.value = []
    currentAssistant.value = assistant
    showAssistantPicker.value = false
    initChat()
  }
}

// ========== 滚动与渲染工具函数 ==========

/** 将消息列表滚动到最新一条（底部） */
const scrollToBottom = () => {
  nextTick(() => {
    if (messagesContainer.value) {
      messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
    }
  })
}

/**
 * HTML 转义，防止 XSS
 * @param text - 原始文本
 * @returns 转义后的 HTML字符串
 */
const escapeHtml = (text: string): string => {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// ========== 聊天初始化 ==========

/**
 * 初始化聊天会话
 * 1. 调用 /chat/init 获取 AI 初始化消息和用户情绪状态
 * 2. 尝试从 localStorage 加载今日历史记录并追加
 */
const initChat = async () => {
  // 先调用 API 获取最新的情绪状态
  try {
    const response = await api.get('/chat/init', {
      params: { userId: authStore.user?.id, assistantId: currentAssistant.value.id },
    }) as { success: boolean; data?: unknown; message?: string }

    if (response.success && response.data) {
      const data = response.data as { emotionType?: string; message?: string; greeting?: string }
      if (data.emotionType) {
        currentEmotionType.value = emotionTypeToEnglish[data.emotionType] || data.emotionType
        currentEmotionTypeDisplay.value = data.emotionType
      }
      messages.value.push({
        role: 'ai',
        content: data.message || data.greeting || '',
      })
      // 保存初始化后的对话
      if (authStore.user?.id) {
        saveChatHistory(authStore.user.id, currentAssistant.value.id, messages.value)
      }
      scrollToBottom()
    }
  } catch (error) {
    console.error('Init chat error:', error)
    messages.value.push({
      role: 'ai',
      content: `你好！我是${currentAssistant.value.name}，${currentAssistant.value.description}`,
    })
    // 保存初始化后的对话
    if (authStore.user?.id) {
      saveChatHistory(authStore.user.id, currentAssistant.value.id, messages.value)
    }
  }

  // 尝试加载本地聊天历史（追加到已有消息后面）
  const userId = authStore.user?.id
  if (userId) {
    const history = loadChatHistory(userId, currentAssistant.value.id)
    // 只加载历史记录中除第一条（AI初始化消息）之外的内容，避免重复
    if (history && history.length > 1) {
      const existingFirstMsg = messages.value[0]
      const hasAiInitMsg = existingFirstMsg && existingFirstMsg.role === 'ai'
      if (hasAiInitMsg) {
        // 保留AI初始化消息，追加后续历史记录
        const historyWithoutFirst = history.slice(1)
        messages.value.push(...historyWithoutFirst)
      } else {
        messages.value = history
      }
      scrollToBottom()
    }
  }
}

// ========== 发送消息 ==========

/**
 * 发送用户消息，接收 AI 回复
 *
 * 流程：
 * 1. 将用户消息添加到消息列表并清空输入框
 * 2. 显示 AI 打字动画
 * 3. 调用 /chat/stream 接口获取 AI 回复
 * 4. 关闭打字动画，追加 AI 消息
 * 5. 保存完整对话到 localStorage
 */
const sendMessage = async () => {
  if (!inputMessage.value.trim()) return

  const userMessage = inputMessage.value.trim()
  messages.value.push({
    role: 'user',
    content: userMessage,
  })
  inputMessage.value = ''
  scrollToBottom()

  isTyping.value = true

  try {
    const response = await api.post('/chat/stream', {
      userId: authStore.user?.id,
      message: userMessage,
      emotionType: currentEmotionType.value,
      assistantId: currentAssistant.value.id,
    }) as { success: boolean; data?: unknown; message?: string }

    isTyping.value = false

    if (response.success && response.data) {
      const data = response.data as { message?: string }
      messages.value.push({
        role: 'ai',
        content: data.message ?? '',
      })
      // 保存对话（包括AI回复）
      if (authStore.user?.id) {
        saveChatHistory(authStore.user.id, currentAssistant.value.id, messages.value)
      }
    } else {
      ElMessage.error('发送失败，请重试')
    }
  } catch {
    isTyping.value = false
    ElMessage.error('发送失败，请重试')
  }

  scrollToBottom()
}

// ========== 生命周期 ==========
onMounted(() => {
  initChat()
})
</script>

<style scoped>
/* CSS 变量 - 统一设计系统 */
.chat-page {
  --primary-color: #81c784;
  --primary-hover: #66bb6a;
  --text-color: #333;
  --text-muted: #888;
  --border-color: #333;
  --bg-color: #fafaf7;
  --shadow: 2px 2px 0 #333;
  --shadow-sm: 2px 2px 0 rgba(0,0,0,0.15);
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
}

.chat-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-width: 900px;
  margin: 0 auto;
  position: relative;
  overflow: hidden;
}

/* 背景装饰 */
.bg-decor {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}

.bg-circle {
  position: absolute;
  border-radius: 50%;
  opacity: 0.1;
}

.c1 {
  width: 250px;
  height: 250px;
  background: var(--primary-color);
  top: -80px;
  right: -60px;
}

.c2 {
  width: 180px;
  height: 180px;
  background: #ffe082;
  bottom: 100px;
  left: -40px;
}

/* 头部 */
.chat-header {
  display: flex;
  align-items: center;
  padding: 1rem;
  border-bottom: 2px solid #e0e0e0;
  background: #fff;
  flex-shrink: 0;
  z-index: 300;
  position: relative;
}

.header-avatar {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  border: 2.5px solid var(--border-color);
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: var(--shadow);
  flex-shrink: 0;
}

.avatar-text {
  font-size: 18px;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.2);
}

.chat-info {
  margin-left: 0.75rem;
  flex: 1;
}

.chat-info h3 {
  font-size: 1rem;
  margin-bottom: 2px;
  color: var(--text-color);
  font-weight: 700;
}

.chat-status {
  font-size: 0.75rem;
  color: var(--text-muted);
  font-weight: 500;
}

/* 助手选择器 */
.assistant-selector {
  position: relative;
}

.btn-change-assistant {
  padding: 0.4rem 0.75rem;
  font-size: 0.8rem;
  font-weight: 700;
  background: #fff;
  color: var(--text-color);
  border: 2px solid var(--border-color);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
  box-shadow: var(--shadow);
}

.btn-change-assistant:hover {
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--border-color);
  background: #fffde7;
}

.picker-overlay {
  position: fixed;
  inset: 0;
  z-index: 299;
  background: rgba(0, 0, 0, 0.3);
}

.assistant-picker-popup {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 300px;
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 120px);
  background: #fff;
  border: 2.5px solid var(--border-color);
  border-radius: var(--radius-lg);
  box-shadow: 4px 4px 0 var(--border-color);
  z-index: 400;
  overflow: hidden;
  animation: popIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes popIn {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.9); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

.picker-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 2px solid #eee;
  font-weight: 700;
  color: var(--text-color);
  font-size: 0.9rem;
}

.btn-close-picker {
  background: none;
  border: none;
  font-size: 18px;
  cursor: pointer;
  color: var(--text-muted);
  padding: 0;
  line-height: 1;
}

.btn-close-picker:hover {
  color: var(--text-color);
}

.assistant-list {
  max-height: 340px;
  overflow-y: auto;
  padding: 0.5rem;
}

.assistant-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background 0.15s ease;
  border: 2px solid transparent;
}

.assistant-item:hover {
  background: #f5f5f5;
}

.assistant-item.active {
  background: #fffde7;
  border-color: var(--primary-color);
}

.assistant-avatar-small {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-sm);
  border: 2px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.assistant-item-text {
  flex: 1;
  min-width: 0;
}

.assistant-name {
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--text-color);
  margin-bottom: 2px;
}

.assistant-desc {
  font-size: 0.75rem;
  color: var(--text-muted);
  line-height: 1.3;
}

/* 聊天区域 */
.chat-area {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  z-index: 1;
}

.chat-messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  padding-bottom: calc(1rem + 70px);
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: var(--bg-color);
}

.message-row {
  display: flex;
  justify-content: flex-start;
}

.message-user {
  justify-content: flex-end;
}

.message-bubble {
  display: inline-flex;
  align-items: flex-start;
  gap: 0.5rem;
  max-width: 75%;
  padding: 0.6rem 0.9rem;
  border-radius: var(--radius-lg);
  line-height: 1.5;
  word-break: break-word;
  font-size: 0.9rem;
}

/* 用户消息气泡特定优化 */
.bubble-user {
  background: var(--primary-color);
  color: #fff;
  border-bottom-right-radius: 4px;
  box-shadow: var(--shadow-sm);
}

/* AI 气泡样式 */
.bubble-ai {
  background: #fff;
  border: 2px solid var(--border-color);
  color: var(--text-color);
  border-bottom-left-radius: 4px;
  box-shadow: 2px 2px 0 #ccc;
}

.bubble-avatar {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: 1.5px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 700;
  color: var(--text-color);
  flex-shrink: 0;
}

.bubble-content {
  flex: 1;
  word-break: break-word; /* 同样应用到内容区域，确保长文本换行 */
  overflow-wrap: break-word; /* 兼容性更好的换行属性 */
  white-space: normal;
  line-height: 1.5;
}

.typing-bubble {
  padding: 0.6rem 1rem;
}

.typing-dots {
  display: flex;
  gap: 4px;
  align-items: center;
}

.typing-dot {
  width: 8px;
  height: 8px;
  background: var(--text-muted);
  border-radius: 50%;
  animation: typing 1.4s infinite;
}

.typing-dot:nth-child(2) { animation-delay: 0.2s; }
.typing-dot:nth-child(3) { animation-delay: 0.4s; }

@keyframes typing {
  0%, 60%, 100% { transform: translateY(0); opacity: 0.5; }
  30% { transform: translateY(-6px); opacity: 1; }
}

/* 输入区域 */
.chat-input-container {
  display: flex;
  gap: 0.6rem;
  padding: 1rem;
  padding-bottom: calc(1rem + env(safe-area-inset-bottom, 0px));
  background: #fff;
  border-top: 2px solid #e0e0e0;
  flex-shrink: 0;
  z-index: 100;
  position: fixed;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  max-width: 900px;
}

.chat-input-native {
  flex: 1;
  padding: 0.65rem 1rem;
  font-size: 0.9rem;
  border: 2.5px solid var(--border-color);
  border-radius: var(--radius-md);
  background: #fff;
  color: var(--text-color);
  outline: none;
  transition: all 0.2s ease;
  font-family: inherit;
}

.chat-input-native:focus {
  border-color: var(--primary-color);
  box-shadow: 2px 2px 0 var(--primary-color);
}

.chat-input-native::placeholder {
  color: #bbb;
  font-weight: 400;
}

.btn-send {
  padding: 0.65rem 1.2rem;
  font-size: 0.9rem;
  font-weight: 700;
  background: var(--primary-color);
  color: #fff;
  border: 2.5px solid var(--border-color);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
  box-shadow: var(--shadow);
}

.btn-send:hover {
  background: var(--primary-hover);
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--border-color);
}

.btn-send:active {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 var(--border-color);
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .chat-page {
    max-width: 100%;
  }

  .chat-header {
    padding: 0.75rem;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .chat-info {
    flex: 1;
    min-width: 150px;
  }

  .chat-info h3 {
    font-size: 0.95rem;
  }

  .assistant-selector {
    order: 3;
    width: 100%;
  }

  .btn-change-assistant {
    width: 100%;
  }

  .assistant-picker-popup {
    width: 320px;
  }

  .assistant-list {
    max-height: 280px;
  }

  .bg-circle {
    display: none;
  }

  /* 移动端调整气泡最大宽度 */
  .message-bubble {
    max-width: 85%;
  }
}

@media (max-width: 480px) {
  .chat-page {
    padding: 0;
  }

  .chat-header {
    padding: 0.6rem;
    border-bottom-width: 1.5px;
  }

  .header-avatar {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    border-width: 2px;
  }

  .avatar-text {
    font-size: 16px;
  }

  .chat-info {
    margin-left: 0.5rem;
  }

  .chat-info h3 {
    font-size: 0.9rem;
  }

  .chat-status {
    font-size: 0.7rem;
  }

  .btn-change-assistant {
    padding: 0.35rem 0.6rem;
    font-size: 0.75rem;
    border-radius: 8px;
  }

  .picker-header {
    padding: 0.6rem 0.75rem;
    font-size: 0.85rem;
  }

  .assistant-item {
    padding: 0.5rem;
    gap: 0.5rem;
  }

  .assistant-avatar-small {
    width: 30px;
    height: 30px;
    border-radius: 8px;
    font-size: 12px;
  }

  .assistant-name {
    font-size: 0.85rem;
  }

  .assistant-desc {
    font-size: 0.7rem;
  }

  .chat-messages {
    padding: 0.75rem;
    gap: 0.5rem;
  }

  .message-bubble {
    max-width: 85%;
    padding: 0.5rem 0.75rem;
    font-size: 0.85rem;
    border-radius: var(--radius-md);
  }

  .bubble-avatar {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    font-size: 10px;
  }

  .chat-input-container {
    padding: 0.75rem;
    gap: 0.5rem;
    bottom: 50px;
  }

  .chat-input-native {
    padding: 0.55rem 0.85rem;
    font-size: 0.85rem;
    border-radius: 12px;
  }

  .btn-send {
    padding: 0.55rem 1rem;
    font-size: 0.85rem;
    border-radius: 12px;
  }
}

@media (max-width: 360px) {
  .header-avatar {
    width: 32px;
    height: 32px;
  }

  .avatar-text {
    font-size: 14px;
  }

  .chat-info h3 {
    font-size: 0.85rem;
  }

  .message-bubble {
    max-width: 90%;
    padding: 0.45rem 0.65rem;
    font-size: 0.8rem;
  }

  .bubble-avatar {
    width: 20px;
    height: 20px;
    font-size: 9px;
  }
}
</style>