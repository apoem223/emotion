<template>
  <div class="calendar-page">
    <!-- 背景装饰 -->
    <div class="bg-decor">
      <div class="bg-circle c1"></div>
      <div class="bg-circle c2"></div>
    </div>

    <!-- 日历头部 -->
    <div class="calendar-header">
      <button class="btn-nav" @click="prevMonth">◀</button>
      <div class="header-title">
        <span class="title-icon">📅</span>
        <h2>{{ currentYear }}年{{ currentMonth }}月</h2>
      </div>
      <button class="btn-nav" @click="nextMonth">▶</button>
    </div>

    <!-- 日历网格 -->
    <div class="calendar-card">
      <div class="calendar-weekday">
        <div v-for="day in weekdays" :key="day" class="weekday-item">{{ day }}</div>
      </div>
      <div class="calendar-grid">
        <div
          v-for="(day, index) in calendarDays"
          :key="index"
          class="calendar-day"
          :class="{ 'empty': !day.date, 'today': day.isToday, 'has-emotion': day.emotion }"
          @click="day.date && openDayDetail(day)"
        >
          <span class="day-number">{{ day.date || '' }}</span>
          <span v-if="day.emotion" class="day-emotion">{{ day.emotion }}</span>
          <span v-if="day.count > 1" class="day-count">{{ day.count }}</span>
        </div>
      </div>
    </div>

    <!-- 情绪图例 -->
    <div class="emotion-legend">
      <h3 class="legend-title">😊 情绪图例</h3>
      <div class="legend-items">
        <div v-for="emotion in emotionList" :key="emotion.type" class="legend-item">
          <span class="legend-icon">{{ emotion.icon }}</span>
          <span class="legend-name">{{ emotion.name }}</span>
        </div>
      </div>
    </div>

    <!-- 日期详情弹窗 -->
    <el-dialog v-model="showDayDialog" :title="'📝 ' + (selectedDay?.date || '')" width="360px" class="kawaii-dialog">
      <div v-if="selectedDay" class="day-detail-content">
        <div v-if="selectedDay.emotion" class="day-detail-emotion">{{ selectedDay.emotion }}</div>
        <div v-else class="day-detail-no-emotion">今日尚未检测情绪</div>

        <div v-if="selectedDay.imageUrl" class="day-detail-image">
          <img :src="selectedDay.imageUrl" alt="心情图片" />
        </div>

        <div class="day-detail-note">
          <textarea
            v-model="noteContent"
            class="note-textarea"
            placeholder="记录今天的心情..."
            rows="3"
          ></textarea>
          <el-button class="btn-save-note" @click="saveNote">保存心情</el-button>
        </div>

        <el-upload
          class="day-image-uploader"
          :show-file-list="false"
          :http-request="(options: { file: File }) => handleImageUpload(options.file)"
          accept="image/*"
          @click.stop
        >
          <el-button>{{ selectedDay.imageUrl ? '修改心情图片' : '上传心情图片' }}</el-button>
        </el-upload>

        <div class="share-card-section">
          <el-button type="success" @click="generateShareCard">🎨 生成分享卡片</el-button>
        </div>
      </div>
    </el-dialog>

    <!-- 分享卡片 -->
    <div v-if="shareCardData" class="share-card-overlay" @click.self="closeShareCard">
      <div class="share-card" ref="shareCardRef" :style="shareCardStyles">
        <div class="share-card-header" :style="shareCardHeaderStyles">
          <div class="share-card-date">{{ shareCardData.date }}</div>
        </div>
        <div class="share-card-body">
          <div class="share-card-emotion">{{ shareCardData.emotion }}</div>
          <div v-if="shareCardData.imageUrl" class="share-card-image">
            <img :src="shareCardData.imageUrl" alt="心情图片" />
          </div>
          <div v-if="shareCardData.note" class="share-card-note">{{ shareCardData.note }}</div>
        </div>
        <div class="share-card-footer">
          <span>💚 心晴日志</span>
        </div>
      </div>
      <div class="share-card-actions">
        <el-button @click="closeShareCard">关闭</el-button>
        <el-button type="primary" @click="downloadShareCard">💾 保存图片</el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 日历页面模块 - 月度情绪历史查看与分享
 *
 * 核心功能：
 * 1. 按月展示情绪记录日历，带表情图标
 * 2. 点击日期查看详情（可添加文字备注和上传图片）
 * 3. 生成并下载情绪分享卡片（html2canvas 导出为图片）
 * 4. 读取用户在首页设置的卡片样式应用到分享卡片
 */

import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../utils/api'
import { useAuthStore } from '../stores/auth'
import html2canvas from 'html2canvas'

const authStore = useAuthStore()

// ========== 卡片样式（复用首页用户设置的样式） ==========
const cardColor = ref(localStorage.getItem('cardColor') || '#F0F4E8')
const cardTextColor = ref(localStorage.getItem('cardTextColor') || '#2D3A1E')
const cardFontFamily = ref(localStorage.getItem('cardFontFamily') || 'Arial, sans-serif')

/** 分享卡片整体样式（背景色+文字色+字体） */
const shareCardStyles = computed(() => ({
  backgroundColor: cardColor.value,
  color: cardTextColor.value,
  fontFamily: cardFontFamily.value,
}))

/** 分享卡片头部样式（与主体颜色对调） */
const shareCardHeaderStyles = computed(() => ({
  backgroundColor: cardTextColor.value,
  color: cardColor.value,
}))

// ========== 日历状态变量 ==========
const currentYear = ref(new Date().getFullYear())
const currentMonth = ref(new Date().getMonth() + 1)
const emotionsData = ref<Record<string, { emoji: string }>>({}) // key: YYYY-MM-DD, value: {emoji}

/** 当前选中的日期详情（用于弹窗） */
const selectedDay = ref<{ date: string; emotion: string; imageUrl?: string; note?: string } | null>(null)
const showDayDialog = ref(false)       // 是否显示日期详情弹窗
const noteContent = ref('')             // 备注文本框内容

const weekdays = ['日', '一', '二', '三', '四', '五', '六']

// ========== 情绪数据定义 ==========

/** 情绪图例列表 */
const emotionList = [
  { type: 'neutral', name: '平静', icon: '😌' },
  { type: 'happy', name: '开心', icon: '🥰' },
  { type: 'sad', name: '难过', icon: '😢' },
  { type: 'angry', name: '生气', icon: '😤' },
  { type: 'surprised', name: '惊讶', icon: '😲' },
  { type: 'fearful', name: '害怕', icon: '😨' },
  { type: 'disgusted', name: '讨厌', icon: '😣' },
  { type: 'contempt', name: '蔑视', icon: '🙄' },
]

/** 情绪类型到表情的映射 */
const emotionEmojiMap: Record<string, string> = {
  neutral: '😌',
  happy: '🥰',
  sad: '😢',
  angry: '😤',
  surprised: '😲',
  fearful: '😨',
  disgusted: '😣',
  contempt: '🙄',
}

/**
 * 计算日历网格数据
 * @returns包含每日日期、是否今天、情绪表情的数组
 *
 * 逻辑：
 * 1. 计算本月第一天的星期几，补齐月初空白（null 日期）
 * 2. 遍历本月所有日期，判断是否今天、获取情绪表情
 */
const calendarDays = computed(() => {
  const days: Array<{ date: number | null; isToday: boolean; emotion: string | null; count: number }> = []

  const firstDay = new Date(currentYear.value, currentMonth.value - 1, 1)
  const lastDay = new Date(currentYear.value, currentMonth.value, 0)
  const startWeekday = firstDay.getDay()
  const daysInMonth = lastDay.getDate()

  // 补齐月初空白格
  for (let i = 0; i < startWeekday; i++) {
    days.push({ date: null, isToday: false, emotion: null, count: 0 })
  }

  const today = new Date()
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday = today.getFullYear() === currentYear.value &&
      today.getMonth() + 1 === currentMonth.value &&
      today.getDate() === d

    const dateKey = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const emotionData = emotionsData.value[dateKey]
    const emotion = emotionData?.emoji || null

    days.push({ date: d, isToday, emotion, count: emotion ? 1 : 0 })
  }

  return days
})

// ========== 日期详情弹窗操作 ==========

/**
 * 打开日期详情弹窗
 * @param day - 被点击的日期格数据
 *
 * 流程：设置选中日期 → 清空备注 → 调用 API 获取该日详情 → 显示弹窗
 */
const openDayDetail = async (day: { date: number | null; emotion: string | null }) => {
  if (!day.date) return
  const dateKey = `${currentYear.value}-${String(currentMonth.value).padStart(2, '0')}-${String(day.date).padStart(2, '0')}`
  selectedDay.value = {
    date: dateKey,
    emotion: day.emotion || '',
  }
  noteContent.value = ''
  try {
    const response = await api.get('/emotions/by-date', {
      params: {
        userId: authStore.user?.id,
        date: dateKey,
      },
    }) as { success: boolean; data?: { image?: string; note?: string } }
    if (response.success && response.data) {
      selectedDay.value!.imageUrl = response.data.image || undefined
      noteContent.value = response.data.note || ''
    }
  } catch (error) {
    console.error('Fetch emotion detail error:', error)
  }
  showDayDialog.value = true
}

// ========== 分享卡片相关 ==========
const shareCardData = ref<{ date: string; emotion: string; imageUrl?: string; note?: string } | null>(null)
const shareCardRef = ref<HTMLElement | null>(null)

/**
 * 保存心情备注到后端
 */
const saveNote = async () => {
  if (!selectedDay.value) return
  try {
    const response = await api.put(`/emotions/date/${selectedDay.value.date}/note`, {
      note: noteContent.value,
    }) as { success: boolean; data?: { note?: string } }
    if (response.success && response.data) {
      selectedDay.value.note = response.data.note
      ElMessage.success('心情记录已保存 💾')
    }
  } catch {
    ElMessage.error('保存失败')
  }
  return false
}

/**
 * 上传心情图片
 * @param file - 文件对象（el-upload 的 http-request 传入）
 */
const handleImageUpload = async (file: File) => {
  if (!selectedDay.value) return

  const formData = new FormData()
  formData.append('file', file)

  try {
    const response = await api.post(`/emotions/date/${selectedDay.value.date}/image`, formData) as { success: boolean; data?: { imageUrl?: string } }
    if (response.success && response.data?.imageUrl) {
      shareCardData.value = {
        date: selectedDay.value.date,
        emotion: selectedDay.value.emotion,
        imageUrl: response.data.imageUrl,
        note: noteContent.value || undefined,
      }
      selectedDay.value.imageUrl = response.data.imageUrl
      ElMessage.success('图片上传成功 🖼️')
    }
  } catch {
    ElMessage.error('图片上传失败')
  }
  return false
}

/** 生成分享卡片（关闭日期弹窗，显示卡片预览） */
const generateShareCard = () => {
  if (!selectedDay.value) return
  showDayDialog.value = false
  shareCardData.value = {
    date: selectedDay.value.date,
    emotion: selectedDay.value.emotion,
    imageUrl: selectedDay.value.imageUrl,
    note: noteContent.value || undefined,
  }
}

/** 关闭分享卡片预览 */
const closeShareCard = () => {
  shareCardData.value = null
}

/**
 * 下载分享卡片为 PNG 图片
 * 使用 html2canvas 将 DOM 转为 canvas 再导出
 */
const downloadShareCard = async () => {
  if (!shareCardRef.value) return

  // 确保图片加载完成后再截图，避免图片空白
  const img = shareCardRef.value.querySelector('img')
  if (img && !img.complete) {
    await new Promise((resolve) => {
      img.onload = resolve
      img.onerror = resolve
    })
  }

  try {
    const canvas = await html2canvas(shareCardRef.value, {
      useCORS: true,
      allowTaint: true,
    })
    const link = document.createElement('a')
    link.download = `情绪卡片-${shareCardData.value?.date}.png`
    link.href = canvas.toDataURL('image/png')
    link.click()
    ElMessage.success('卡片已保存 🎨')
  } catch {
    ElMessage.error('保存失败')
  }
}

// ========== 月份切换与数据获取 ==========

/**
 * 从后端获取本月情绪数据
 * 更新 emotionsData（key: date string, value: {emoji}）
 */
const fetchMonthlyEmotions = async () => {
  try {
    const response = await api.get('/emotions/month', {
      params: {
        userId: authStore.user?.id,
        year: currentYear.value,
        month: currentMonth.value,
      },
    }) as { success: boolean; data?: unknown; message?: string }

    if (response.success && response.data) {
      const data = response.data as Array<{ date: string; type: string }>
      emotionsData.value = {}
      data.forEach(item => {
        emotionsData.value[item.date] = {
          emoji: emotionEmojiMap[item.type] || '😌',
        }
      })
    }
  } catch (error) {
    console.error('Fetch emotions error:', error)
  }
}

/** 上一个月 */
const prevMonth = () => {
  if (currentMonth.value === 1) {
    currentYear.value--
    currentMonth.value = 12
  } else {
    currentMonth.value--
  }
  fetchMonthlyEmotions()
}

/** 下一个月 */
const nextMonth = () => {
  if (currentMonth.value === 12) {
    currentYear.value++
    currentMonth.value = 1
  } else {
    currentMonth.value++
  }
  fetchMonthlyEmotions()
}

// ========== 生命周期 ==========
onMounted(() => {
  fetchMonthlyEmotions()
})
</script>

<style scoped>
.calendar-page {
  padding: 1rem;
  max-width: 600px;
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
  width: 200px;
  height: 200px;
  background: #81c784;
  top: -50px;
  left: -50px;
}

.c2 {
  width: 150px;
  height: 150px;
  background: #f48fb1;
  bottom: 200px;
  right: -30px;
}

/* 头部 */
.calendar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
  position: relative;
  z-index: 1;
}

.header-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.title-icon {
  font-size: 1.2rem;
}

.calendar-header h2 {
  font-size: 1.2rem;
  color: #333;
  font-weight: 800;
}

.btn-nav {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  border: 2.5px solid #333;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 0.9rem;
  transition: all 0.15s ease;
  box-shadow: 2px 2px 0 #333;
  font-family: inherit;
  color: #333;
}

.btn-nav:hover {
  background: #fffde7;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 #333;
}

.btn-nav:active {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 #333;
}

/* 日历卡片 */
.calendar-card {
  background: #fff;
  border: 2.5px solid #333;
  border-radius: 20px;
  padding: 1rem;
  box-shadow: 4px 4px 0 #333;
  position: relative;
  z-index: 1;
  animation: cardAppear 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes cardAppear {
  from { opacity: 0; transform: translateY(15px); }
  to { opacity: 1; transform: translateY(0); }
}

.calendar-weekday {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  margin-bottom: 0.5rem;
}

.weekday-item {
  text-align: center;
  font-size: 0.8rem;
  font-weight: 700;
  color: #888;
  padding: 0.4rem;
}

.calendar-grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}

.calendar-day {
  aspect-ratio: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  border-radius: 10px;
  background: #f5f5f5;
  border: 2px solid transparent;
  position: relative;
  cursor: pointer;
  transition: all 0.15s ease;
}

.calendar-day.empty {
  background: transparent;
  border: none;
  cursor: default;
}

.calendar-day:not(.empty):hover {
  background: #fffde7;
  border-color: #81c784;
  transform: scale(1.05);
}

.calendar-day.today {
  background: #e8f5e9;
  border-color: #81c784;
  font-weight: 800;
}

.calendar-day.has-emotion {
  background: #fff;
  border-color: #333;
  box-shadow: 2px 2px 0 #ccc;
}

.day-number {
  font-size: 0.85rem;
  font-weight: 600;
  color: #333;
}

.day-emotion {
  font-size: 12px;
  position: absolute;
  top: 1px;
  right: 2px;
}

.day-count {
  position: absolute;
  bottom: 1px;
  right: 3px;
  font-size: 10px;
  background: #ffe082;
  color: #333;
  border-radius: 6px;
  padding: 0 3px;
  font-weight: 700;
}

/* 情绪图例 */
.emotion-legend {
  margin-top: 1.5rem;
  padding: 1rem;
  background: #fff;
  border: 2.5px solid #333;
  border-radius: 16px;
  box-shadow: 3px 3px 0 #333;
  position: relative;
  z-index: 1;
}

.legend-title {
  font-size: 1rem;
  margin-bottom: 0.75rem;
  color: #333;
  font-weight: 800;
}

.legend-items {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.75rem;
  color: #333;
}

.legend-icon {
  font-size: 18px;
}

.legend-name {
  font-weight: 600;
}

/* 详情弹窗 */
.day-detail-content {
  text-align: center;
  padding: 0.5rem 0;
}

.day-detail-emotion {
  font-size: 56px;
  margin-bottom: 1rem;
  animation: bounce 2s ease-in-out infinite;
}

.day-detail-no-emotion {
  font-size: 16px;
  color: #888;
  margin-bottom: 1rem;
  font-weight: 500;
}

@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.08); }
}

.day-detail-image {
  margin-bottom: 1rem;
}

.day-detail-image img {
  max-width: 100%;
  max-height: 150px;
  border-radius: 14px;
  border: 2px solid #333;
  box-shadow: 2px 2px 0 #ccc;
}

.day-detail-note {
  margin-bottom: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  align-items: stretch;
}

.note-textarea {
  width: 100%;
  padding: 0.75rem;
  font-size: 0.9rem;
  border: 2.5px solid #333;
  border-radius: 12px;
  background: #fff;
  color: #333;
  resize: none;
  font-family: inherit;
  box-sizing: border-box;
}

.note-textarea:focus {
  outline: none;
  border-color: #81c784;
  box-shadow: 2px 2px 0 #81c784;
}

.note-textarea::placeholder {
  color: #bbb;
}

.btn-save-note {
  background: #81c784 !important;
  border-color: #333 !important;
  color: #fff !important;
  font-weight: 700;
  border-radius: 10px !important;
  font-family: inherit;
}

.btn-save-note:hover {
  background: #66bb6a !important;
}

.day-image-uploader {
  margin-bottom: 1rem;
}

.day-image-uploader :deep(.el-button) {
  background: #fff !important;
  color: #333 !important;
  border: 2px solid #333 !important;
  border-radius: 10px !important;
  font-weight: 700;
  font-family: inherit;
}

.share-card-section {
  border-top: 2px dashed #eee;
  padding-top: 1rem;
}

.share-card-section :deep(.el-button--success) {
  background: #81c784 !important;
  border-color: #333 !important;
  color: #fff !important;
  border-radius: 10px !important;
  font-weight: 700;
  font-family: inherit;
}

/* 分享卡片 */
.share-card-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 200;
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.share-card {
  border: 3px solid #333;
  border-radius: 20px;
  text-align: center;
  width: 320px;
  overflow: hidden;
  box-shadow: 6px 6px 0 #333;
  animation: popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

.share-card-header {
  padding: 1rem;
}

.share-card-date {
  font-size: 1rem;
  font-weight: 700;
}

.share-card-body {
  padding: 1.5rem;
}

.share-card-emotion {
  font-size: 72px;
  margin-bottom: 0.75rem;
}

.share-card-image {
  margin-top: 0.75rem;
}

.share-card-image img {
  max-width: 100%;
  max-height: 180px;
  border-radius: 12px;
  border: 2px solid #333;
}

.share-card-note {
  margin-top: 0.75rem;
  font-size: 0.9rem;
  color: #333;
  text-align: center;
  padding: 0.6rem;
  background: #f5f5f5;
  border-radius: 10px;
  white-space: pre-wrap;
  border: 2px solid #333;
}

.share-card-footer {
  padding: 0.6rem;
  font-size: 0.8rem;
  opacity: 0.7;
}

.share-card-actions {
  display: flex;
  gap: 0.75rem;
  margin-top: 1.5rem;
}

.share-card-actions :deep(.el-button) {
  border: 2px solid #333 !important;
  border-radius: 10px !important;
  font-weight: 700;
  font-family: inherit;
}

.share-card-actions :deep(.el-button--primary) {
  background: #81c784 !important;
  color: #fff !important;
}

/* Dialog 自定义 */
:deep(.kawaii-dialog) {
  border: 3px solid #333 !important;
  border-radius: 20px !important;
  box-shadow: 6px 6px 0 #333 !important;
}

:deep(.kawaii-dialog .el-dialog__header) {
  border-bottom: 2px solid #eee;
  padding: 1rem;
  font-weight: 800;
  color: #333;
}

:deep(.kawaii-dialog .el-dialog__body) {
  padding: 1.25rem;
  color: #333;
}

:deep(.kawaii-dialog .el-dialog__footer) {
  border-top: 2px solid #eee;
  padding: 1rem;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .calendar-page {
    padding: 0.75rem;
    max-width: 100%;
  }

  .calendar-header {
    margin-bottom: 0.75rem;
  }

  .calendar-header h2 {
    font-size: 1.1rem;
  }

  .btn-nav {
    width: 36px;
    height: 36px;
    font-size: 0.85rem;
    border-radius: 10px;
  }

  .calendar-card {
    padding: 0.85rem;
    border-radius: 16px;
    box-shadow: 3px 3px 0 #333;
  }

  .weekday-item {
    font-size: 0.7rem;
    padding: 0.3rem;
  }

  .calendar-grid {
    gap: 3px;
  }

  .calendar-day {
    border-radius: 8px;
  }

  .day-number {
    font-size: 0.8rem;
  }

  .day-emotion {
    font-size: 10px;
  }

  .day-count {
    font-size: 9px;
    padding: 0 2px;
  }

  .emotion-legend {
    margin-top: 1rem;
    padding: 0.85rem;
    border-radius: 14px;
  }

  .legend-title {
    font-size: 0.95rem;
    margin-bottom: 0.5rem;
  }

  .legend-items {
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem;
  }

  .legend-item {
    font-size: 0.7rem;
  }

  .legend-icon {
    font-size: 16px;
  }

  .bg-circle {
    display: none;
  }

  .share-card {
    width: 280px;
  }

  .share-card-emotion {
    font-size: 56px;
  }
}

@media (max-width: 480px) {
  .calendar-page {
    padding: 0.5rem;
  }

  .calendar-header {
    margin-bottom: 0.5rem;
  }

  .calendar-header h2 {
    font-size: 1rem;
  }

  .title-icon {
    font-size: 1rem;
  }

  .btn-nav {
    width: 32px;
    height: 32px;
    border-radius: 8px;
    font-size: 0.8rem;
    border-width: 2px;
    box-shadow: 1px 1px 0 #333;
  }

  .btn-nav:hover {
    transform: translate(-1px, -1px);
    box-shadow: 2px 2px 0 #333;
  }

  .calendar-card {
    padding: 0.75rem;
    border-width: 2px;
    border-radius: 14px;
    box-shadow: 2px 2px 0 #333;
  }

  .calendar-weekday {
    margin-bottom: 0.4rem;
  }

  .weekday-item {
    font-size: 0.65rem;
    padding: 0.25rem;
  }

  .calendar-grid {
    gap: 2px;
  }

  .calendar-day:not(.empty):hover {
    transform: scale(1.02);
  }

  .day-number {
    font-size: 0.75rem;
  }

  .day-emotion {
    font-size: 9px;
    top: 0;
    right: 1px;
  }

  .day-count {
    font-size: 8px;
    bottom: 0;
    right: 2px;
    padding: 0 2px;
    border-radius: 4px;
  }

  .emotion-legend {
    margin-top: 0.75rem;
    padding: 0.75rem;
    border-width: 2px;
    border-radius: 12px;
    box-shadow: 2px 2px 0 #333;
  }

  .legend-title {
    font-size: 0.9rem;
    margin-bottom: 0.4rem;
  }

  .legend-items {
    grid-template-columns: repeat(4, 1fr);
    gap: 0.3rem;
  }

  .legend-item {
    font-size: 0.65rem;
    gap: 0.2rem;
  }

  .legend-icon {
    font-size: 14px;
  }

  .legend-name {
    font-size: 0.6rem;
  }

  .share-card {
    width: 260px;
    border-radius: 16px;
    border-width: 2px;
    box-shadow: 4px 4px 0 #333;
  }

  .share-card-header {
    padding: 0.75rem;
  }

  .share-card-date {
    font-size: 0.9rem;
  }

  .share-card-body {
    padding: 1rem;
  }

  .share-card-emotion {
    font-size: 48px;
  }

  .share-card-image img {
    max-height: 140px;
  }

  .share-card-note {
    font-size: 0.85rem;
    padding: 0.5rem;
  }

  .share-card-footer {
    padding: 0.5rem;
    font-size: 0.75rem;
  }

  .share-card-actions {
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .day-detail-emotion {
    font-size: 48px;
  }

  .day-detail-image img {
    max-height: 120px;
  }

  .note-textarea {
    padding: 0.6rem;
    font-size: 0.85rem;
    border-radius: 10px;
  }
}

@media (max-width: 360px) {
  .calendar-day {
    border-radius: 6px;
  }

  .day-number {
    font-size: 0.7rem;
  }

  .day-emotion {
    font-size: 8px;
  }

  .legend-items {
    grid-template-columns: repeat(2, 1fr);
  }

  .share-card {
    width: 240px;
  }

  .share-card-emotion {
    font-size: 40px;
  }
}
</style>