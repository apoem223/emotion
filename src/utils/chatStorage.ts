/**
 * 聊天记录本地存储工具模块
 * 以用户ID + 助手ID + 日期(YYYY-MM-DD)为 key 存储单日对话历史
 * 设计理念：每日对话独立存储，避免 localStorage 无限增长
 */

export interface ChatMessage {
  role: 'ai' | 'user'
  content: string
}

export interface ChatHistory {
  assistantId: string
  messages: ChatMessage[]
  lastUpdate: string // ISO 时间戳，用于判断是否过期
}

/**
 * 获取今日日期字符串，格式 YYYY-MM-DD
 * 用于生成存储 key 和判断记录是否过期
 */
export const getTodayKey = (): string => {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

/**
 * 生成 localStorage 存储 key
 * 格式：chat_history_{userId}_{assistantId}_{date}
 */
const generateStorageKey = (userId: string | number, assistantId: string): string => {
  return `chat_history_${userId}_${assistantId}_${getTodayKey()}`
}

/**
 * 保存聊天记录到 localStorage
 * @param userId - 用户ID
 * @param assistantId - 助手ID
 * @param messages -消息数组
 */
export const saveChatHistory = (userId: string | number, assistantId: string, messages: ChatMessage[]): void => {
  try {
    const key = generateStorageKey(userId, assistantId)
    const history: ChatHistory = {
      assistantId,
      messages,
      lastUpdate: new Date().toISOString(),
    }
    localStorage.setItem(key, JSON.stringify(history))
  } catch (error) {
    console.error('Failed to save chat history:', error)
  }
}

/**
 * 从 localStorage 加载今日聊天记录
 * @returns 如果有今日记录则返回消息数组，否则返回 null
 */
export const loadChatHistory = (userId: string | number, assistantId: string): ChatMessage[] | null => {
  try {
    const key = generateStorageKey(userId, assistantId)
    const stored = localStorage.getItem(key)
    if (!stored) return null

    const history: ChatHistory = JSON.parse(stored)
    // 检查记录是否属于今天，过期记录不返回
    if (history.lastUpdate && history.lastUpdate.startsWith(getTodayKey())) {
      return history.messages
    }
    return null
  } catch (error) {
    console.error('Failed to load chat history:', error)
    return null
  }
}

/**
 * 清除指定聊天的今日记录
 * @param userId - 用户ID
 * @param assistantId - 助手ID
 */
export const clearChatHistory = (userId: string | number, assistantId: string): void => {
  try {
    const key = generateStorageKey(userId, assistantId)
    localStorage.removeItem(key)
  } catch (error) {
    console.error('Failed to clear chat history:', error)
  }
}