<template>
  <div class="home-page">
    <!-- 背景装饰 -->
    <div class="bg-decor">
      <div class="bg-circle circle-1"></div>
      <div class="bg-circle circle-2"></div>
      <div class="bg-circle circle-3"></div>
    </div>

    <!-- 样式选择器 -->
    <div class="style-picker-section">
      <span class="style-picker-label">🎨 我想更改卡片样式</span>
      <div class="style-pickers">
        <div class="picker-item">
          <label>背景色</label>
          <input type="color" v-model="cardColor" class="color-input" @change="saveCardStyles" />
        </div>
        <div class="picker-item">
          <label>文字色</label>
          <input type="color" v-model="cardTextColor" class="color-input" @change="saveCardStyles" />
        </div>
        <div class="picker-item">
          <label>字体</label>
          <select v-model="cardFontFamily" class="font-select">
            <option value="Arial, sans-serif">Arial</option>
            <option value="'Georgia', serif">Georgia</option>
            <option value="'Times New Roman', serif">Times New Roman</option>
            <option value="'Courier New', monospace">Courier New</option>
            <option value="'Microsoft YaHei', sans-serif">微软雅黑</option>
          </select>
        </div>
      </div>
    </div>

    <!-- 翻转卡片 -->
    <div class="flip-card" :class="{ flipped: showResult }">
      <div class="flip-card-inner">
        <!-- 正面：拍照 -->
        <div class="flip-card-front card-kawaii" :style="cardStyles">
          <p class="card-tip">📸 点击摄像头，记录下今天的心情吧</p>

          <div class="camera-container" @click="openCamera">
            <video ref="videoRef" class="video-preview" v-show="isCameraOpen" autoplay></video>
            <div v-show="!isCameraOpen && !uploadedImage" class="camera-placeholder">
              <span class="camera-icon">📷</span>
              <p>点击开启摄像头</p>
            </div>
            <img v-if="uploadedImage" :src="uploadedImage" class="uploaded-preview" alt="上传的照片" />
          </div>

          <div v-if="!isCameraOpen" class="upload-section">
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              class="file-input-hidden"
              @change="handleFileUpload"
            />
            <button class="btn btn-upload" @click.stop="triggerFileUpload">
              我想上传照片
            </button>
          </div>

          <div v-if="uploadedImage && !isCameraOpen" class="upload-controls">
            <button class="btn btn-primary" @click.stop="detectFromUpload">🔍 分析照片</button>
            <button class="btn btn-secondary" @click.stop="cancelUpload">取消</button>
          </div>

          <div v-if="isCameraOpen" class="camera-controls">
            <button class="btn btn-primary" @click.stop="captureImage">📸 拍照</button>
            <button class="btn btn-secondary" @click.stop="closeCamera">关闭</button>
          </div>

        </div>

        <!-- 背面：结果 -->
        <div class="flip-card-back card-kawaii-back" :style="cardStyles">
          <div class="result-container">
            <span class="emotion-emoji">{{ emotionEmoji }}</span>
            <h2 class="emotion-name">{{ emotionName }}</h2>
          </div>

          <p class="result-tip">结果准确吗？</p>
          <div class="result-buttons">
            <button class="btn btn-primary" @click="confirmEmotion">✅ 准确</button>
            <button class="btn btn-secondary" @click="showEmotionSelector = true">❌ 不准确</button>
          </div>

          <el-dialog v-model="showEmotionSelector" title="请选择正确的情绪" width="340px" class="kawaii-dialog">
            <div class="emotion-selector">
              <button
                v-for="emotion in emotionList"
                :key="emotion.type"
                class="emotion-btn"
                @click="selectEmotion(emotion.type)"
              >
                <span class="emotion-btn-emoji">{{ emotion.emoji }}</span>
                <span class="emotion-btn-name">{{ emotion.name }}</span>
              </button>
            </div>
          </el-dialog>
        </div>
      </div>
    </div>

    <!-- 今日已记录提示 -->
    <el-dialog v-model="showConfirmDialog" title="📅 今日情绪已记录" width="360px" class="kawaii-dialog" :close-on-click-modal="false">
      <div class="confirm-dialog-content">
        <p>今日情绪已记录完毕，需要更改情绪吗？</p>
        <div class="current-emotion">
          <span class="current-emotion-emoji">{{ emotionEmoji }}</span>
          <span class="current-emotion-name">{{ emotionName }}</span>
        </div>
      </div>
      <template #footer>
        <div class="confirm-dialog-footer">
          <button class="btn btn-secondary" @click="confirmNoChange">不需要</button>
          <button class="btn btn-primary" @click="proceedToCamera">需要</button>
        </div>
      </template>
    </el-dialog>

    <!-- 重新拍摄确认 -->
    <el-dialog v-model="showChangeConfirmDialog" title="🔄 确认更改" width="340px" class="kawaii-dialog" :close-on-click-modal="false">
      <div class="confirm-dialog-content">
        <p>确定要重新拍摄更改今日情绪吗？</p>
      </div>
      <template #footer>
        <div class="confirm-dialog-footer">
          <button class="btn btn-secondary" @click="showChangeConfirmDialog = false">取消</button>
          <button class="btn btn-primary" @click="startNewCapture">确定</button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
/**
 * 首页模块 - 情绪检测与记录
 *
 * 核心功能：
 * 1. 摄像头拍照或本地上传图片进行情绪识别
 * 2. 通过翻转卡片展示情绪检测结果
 * 3. 支持用户手动修正不准确的识别结果
 * 4. 自定义卡片样式（背景色、文字色、字体）
 */

import { ref, computed, onMounted, onUnmounted } from 'vue'
import { ElMessage } from 'element-plus'
import api from '../utils/api'
import { useAuthStore } from '../stores/auth'

const authStore = useAuthStore()

// ========== DOM 引用 ==========
const videoRef = ref<HTMLVideoElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)

// ========== 状态变量 ==========
const isCameraOpen = ref(false)           // 摄像头是否已开启
const uploadedImage = ref<string | null>(null)  // 上传图片的 Base64 URL
const showResult = ref(false)            // 是否显示结果卡片（翻转）
const showEmotionSelector = ref(false)   // 是否显示情绪选择弹窗
const showConfirmDialog = ref(false)     // 今日已记录提示弹窗
const showChangeConfirmDialog = ref(false) //重新拍摄确认弹窗
const currentEmotionType = ref('')      // 当前情绪类型英文标识
const currentEmotionId = ref<number | null>(null) // 当前情绪记录ID（用于更新）
const hasTodayEmotion = ref(false)        // 今日是否已记录情绪

// ========== 卡片样式（持久化到 localStorage） ==========
const cardColor = ref(localStorage.getItem('cardColor') || '#F0F4E8')
const cardTextColor = ref(localStorage.getItem('cardTextColor') || '#2D3A1E')
const cardFontFamily = ref('Arial, sans-serif')

/** 动态计算卡片样式对象 */
const cardStyles = computed(() => ({
  backgroundColor: cardColor.value,
  color: cardTextColor.value,
  fontFamily: cardFontFamily.value,
}))

/** 保存卡片样式到 localStorage */
const saveCardStyles = () => {
  localStorage.setItem('cardColor', cardColor.value)
  localStorage.setItem('cardTextColor', cardTextColor.value)
}

// ========== 摄像头 MediaStream 引用（用于关闭） ==========
let mediaStream: MediaStream | null = null

// ========== 情绪数据定义 ==========

/** 情绪列表（用于情绪选择器弹窗） */
const emotionList = [
  { type: 'neutral', name: '中性', emoji: '😐' },
  { type: 'happy', name: '高兴', emoji: '😊' },
  { type: 'sad', name: '悲伤', emoji: '😢' },
  { type: 'angry', name: '愤怒', emoji: '😠' },
  { type: 'surprised', name: '惊讶', emoji: '😮' },
  { type: 'fearful', name: '恐惧', emoji: '😨' },
  { type: 'disgusted', name: '厌恶', emoji: '😒' },
  { type: 'contempt', name: '轻蔑', emoji: '🙄' },
]

/** 情绪类型到名称/表情的映射 */
const emotionMap: Record<string, { name: string; emoji: string }> = {
  neutral: { name: '中性', emoji: '😐' },
  happy: { name: '高兴', emoji: '😊' },
  sad: { name: '悲伤', emoji: '😢' },
  angry: { name: '愤怒', emoji: '😠' },
  surprised: { name: '惊讶', emoji: '😮' },
  fearful: { name: '恐惧', emoji: '😨' },
  disgusted: { name: '厌恶', emoji: '😒' },
  contempt: { name: '轻蔑', emoji: '🙄' },
}

/** 当前显示的情绪表情和名称（响应式） */
const emotionEmoji = ref('😐')
const emotionName = ref('中性')

// ========== 摄像头操作 ==========

/**
 * 开启摄像头
 * 若今日已记录情绪，先弹出确认对话框
 */
const openCamera = async () => {
  if (hasTodayEmotion.value) {
    showConfirmDialog.value = true
    return
  }
  try {
    mediaStream = await navigator.mediaDevices.getUserMedia({ video: true })
    if (videoRef.value) {
      videoRef.value.srcObject = mediaStream
      isCameraOpen.value = true
    }
  } catch {
    ElMessage.error('无法访问摄像头，请检查权限设置')
  }
}

/** 从"今日已记录"弹窗点击"需要" →弹出确认更改弹窗 */
const proceedToCamera = () => {
  showConfirmDialog.value = false
  showChangeConfirmDialog.value = true
}

/** 从"今日已记录"弹窗点击"不需要" → 关闭弹窗 */
const confirmNoChange = () => {
  showConfirmDialog.value = false
}

/** 点击"确定"重新拍摄 → 重置状态并开启摄像头 */
const startNewCapture = () => {
  showChangeConfirmDialog.value = false
  hasTodayEmotion.value = false
  uploadedImage.value = null
  openCamera()
}

/** 关闭摄像头，释放 MediaStream 资源 */
const closeCamera = () => {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => track.stop())
    mediaStream = null
  }
  isCameraOpen.value = false
}

// ========== 图片上传操作 ==========

/** 触发隐藏的文件 input */
const triggerFileUpload = () => {
  if (hasTodayEmotion.value) {
    showConfirmDialog.value = true
    return
  }
  fileInputRef.value?.click()
}

/**
 * 处理文件上传
 * 将图片转为 Base64 用于预览
 */
const handleFileUpload = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  if (!file.type.startsWith('image/')) {
    ElMessage.error('请上传图片文件')
    return
  }

  const reader = new FileReader()
  reader.onload = (e) => {
    uploadedImage.value = e.target?.result as string
  }
  reader.readAsDataURL(file)
}

/** 取消上传，清空图片和文件 input */
const cancelUpload = () => {
  uploadedImage.value = null
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

/** 从上传图片进行情绪检测 */
const detectFromUpload = () => {
  if (!uploadedImage.value) return
  detectEmotion()
  uploadedImage.value = null
  if (fileInputRef.value) {
    fileInputRef.value.value = ''
  }
}

// ========== 拍照与情绪检测 ==========

/**
 * 从摄像头捕获当前帧
 * 使用 Canvas 绘制 video 当前画面后调用情绪检测
 */
const captureImage = () => {
  if (!videoRef.value) return
  const canvas = document.createElement('canvas')
  canvas.width = videoRef.value.videoWidth
  canvas.height = videoRef.value.videoHeight
  canvas.getContext('2d')?.drawImage(videoRef.value, 0, 0)
  detectEmotion()
  closeCamera()
}

/**
 * 执行情绪检测
 * 目前为模拟实现（随机选择情绪），正式版应调用后端 AI 接口
 */
const detectEmotion = async () => {
  try {
    ElMessage.info('正在检测情绪...')
    const emotions = ['neutral', 'happy', 'sad', 'angry', 'surprised', 'fearful', 'disgusted', 'contempt']
    const randomEmotion = emotions[Math.floor(Math.random() * emotions.length)]!
    currentEmotionType.value = randomEmotion
    await saveEmotion(currentEmotionType.value)
    emotionEmoji.value = emotionMap[currentEmotionType.value]?.emoji || '😐'
    emotionName.value = emotionMap[currentEmotionType.value]?.name || '中性'
    showResult.value = true
  } catch (error) {
    console.error('Emotion detection error:', error)
    ElMessage.error('情绪检测失败，请重试')
  }
}

/**
 * 保存情绪记录到后端
 */
const saveEmotion = async (type: string) => {
  try {
    const response = await api.post('/emotions', {
      userId: authStore.user?.id,
      type,
    }) as { success: boolean; data?: unknown; message?: string }
    if (response.success && response.data) {
      const data = response.data as { id?: number }
      currentEmotionId.value = data.id ?? null
      hasTodayEmotion.value = true
    }
  } catch (error) {
    console.error('Save emotion error:', error)
  }
}

/**
 *页面加载时检查今日是否已有情绪记录
 * 若有则直接显示历史记录的情绪数据
 */
const checkTodayEmotion = async () => {
  if (!authStore.user?.id) return
  try {
    const today = new Date()
    const dateKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    const response = await api.get('/emotions/month', {
      params: {
        userId: authStore.user.id,
        year: today.getFullYear(),
        month: today.getMonth() + 1,
      },
    }) as { success: boolean; data?: Array<{ date: string; type: string }> }
    if (response.success && response.data) {
      const todayEntry = response.data.find(e => e.date === dateKey)
      if (todayEntry) {
        hasTodayEmotion.value = true
        currentEmotionType.value = todayEntry.type
        emotionEmoji.value = emotionMap[todayEntry.type]?.emoji || '😐'
        emotionName.value = emotionMap[todayEntry.type]?.name || '中性'
      }
    }
  } catch (error) {
    console.error('Check today emotion error:', error)
  }
}

// ========== 情绪确认与修正 ==========

/** 确认情绪检测结果正确，关闭结果卡片 */
const confirmEmotion = () => {
  ElMessage.success('已确认情绪 🎉')
  setTimeout(() => {
    showResult.value = false
  }, 1000)
}

/**
 * 手动选择正确情绪（当检测结果不准确时）
 * @param type - 选中的情绪类型英文标识
 */
const selectEmotion = async (type: string) => {
  currentEmotionType.value = type
  emotionEmoji.value = emotionMap[type]?.emoji ?? '😐'
  emotionName.value = emotionMap[type]?.name ?? '中性'
  showEmotionSelector.value = false
  if (currentEmotionId.value) {
    try {
      await api.put(`/emotions/${currentEmotionId.value}`, { type })
      ElMessage.success('情绪已更新 ✨')
    } catch (error) {
      console.error('Update emotion error:', error)
    }
  }
  hasTodayEmotion.value = true
  showResult.value = false
}

// ========== 生命周期 ==========
onMounted(() => {
  checkTodayEmotion()
})

onUnmounted(() => {
  closeCamera()
})
</script>

<style scoped>
.home-page {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 60px);
  padding: 1.5rem;
  gap: 1.5rem;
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
  opacity: 0.15;
}

.circle-1 {
  width: 300px;
  height: 300px;
  background: #81c784;
  top: -100px;
  right: -50px;
  animation: floatBg 8s ease-in-out infinite;
}

.circle-2 {
  width: 200px;
  height: 200px;
  background: #ffe082;
  bottom: -50px;
  left: -50px;
  animation: floatBg 10s ease-in-out infinite reverse;
}

.circle-3 {
  width: 150px;
  height: 150px;
  background: #f48fb1;
  top: 40%;
  left: 10%;
  animation: floatBg 12s ease-in-out infinite 2s;
}

@keyframes floatBg {
  0%, 100% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(20px, -20px) scale(1.1); }
}

/* 样式选择器 */
.style-picker-section {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  padding: 1rem;
  background: #fff;
  border: 2.5px solid #333;
  border-radius: 20px;
  box-shadow: 4px 4px 0 #333;
  z-index: 1;
}

.style-picker-label {
  font-size: 0.9rem;
  font-weight: 700;
  color: #333;
}

.style-pickers {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  justify-content: center;
}

.picker-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
}

.picker-item label {
  font-size: 0.75rem;
  color: #888;
  font-weight: 600;
}

.color-input {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  border: 2.5px solid #333;
  cursor: pointer;
  padding: 0;
  background: none;
  box-shadow: 2px 2px 0 #ccc;
}

.color-input::-webkit-color-swatch-wrapper { padding: 2px; }
.color-input::-webkit-color-swatch { border-radius: 8px; border: none; }

.font-select {
  padding: 0.4rem 0.6rem;
  border: 2px solid #333;
  border-radius: 10px;
  background: #fff;
  color: #333;
  font-size: 0.8rem;
  cursor: pointer;
  font-family: inherit;
}

/* 翻转卡片 */
.flip-card {
  width: 100%;
  max-width: 400px;
  height: 460px;
  perspective: 1000px;
  z-index: 1;
}

.flip-card-inner {
  position: relative;
  width: 100%;
  height: 100%;
  transition: transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1);
  transform-style: preserve-3d;
}

.flip-card.flipped .flip-card-inner {
  transform: rotateY(180deg);
}

.flip-card-front,
.flip-card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 24px;
  display: flex;
  flex-direction: column;
  padding: 1.5rem;
}

.card-kawaii {
  border: 3px solid #333;
  box-shadow: 6px 6px 0 #333;
  animation: cardAppear 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes cardAppear {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

.card-kawaii-back {
  border: 3px solid #333;
  box-shadow: 6px 6px 0 #333;
  transform: rotateY(180deg);
  justify-content: center;
  align-items: center;
}

.card-tip {
  text-align: center;
  margin-bottom: 1rem;
  font-size: 0.95rem;
  font-weight: 600;
  color: inherit;
}

.camera-container {
  width: 100%;
  height: 240px;
  border-radius: 16px;
  background: #f5f5f5;
  border: 2.5px solid #333;
  display: flex;
  justify-content: center;
  align-items: center;
  cursor: pointer;
  overflow: hidden;
  box-shadow: 3px 3px 0 #ccc;
  transition: all 0.2s ease;
}

.camera-container:hover {
  transform: translate(-1px, -1px);
  box-shadow: 4px 4px 0 #333;
}

.camera-placeholder {
  text-align: center;
  color: inherit;
}

.camera-icon {
  font-size: 56px;
  display: block;
  margin-bottom: 0.5rem;
}

.video-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.uploaded-preview {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.upload-section {
  display: flex;
  justify-content: center;
  margin-top: 1rem;
}

.file-input-hidden {
  display: none;
}

.btn-upload {
  background: #fff;
  color: #333;
}

.btn-upload:hover {
  background: #f5f5f5;
}

.upload-controls {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
  justify-content: center;
}

.camera-controls {
  display: flex;
  gap: 0.75rem;
  margin-top: 1rem;
  justify-content: center;
}

.assistant-section {
  margin-top: auto;
  padding: 0.75rem;
  text-align: center;
  background: rgba(255,255,255,0.8);
  border-radius: 14px;
  border: 2px dashed #ccc;
}

.assistant-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  margin-bottom: 0.4rem;
  border: 2px solid #333;
}

.assistant-text {
  font-size: 0.8rem;
  color: inherit;
  line-height: 1.4;
}

/* 结果页 */
.result-container {
  text-align: center;
  margin-bottom: 1.5rem;
}

.emotion-emoji {
  font-size: 72px;
  display: block;
  margin-bottom: 0.75rem;
  animation: bounce 1s ease-in-out infinite;
}

@keyframes bounce {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.emotion-name {
  font-size: 1.4rem;
  font-weight: 800;
  color: #333;
}

.result-tip {
  text-align: center;
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
  color: #666;
  font-weight: 600;
}

.result-buttons {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}

/* 情绪选择器 */
.emotion-selector {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.5rem;
}

.emotion-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0.5rem;
  border: 2px solid #333;
  border-radius: 12px;
  background: #fff;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
  box-shadow: 2px 2px 0 #333;
}

.emotion-btn:hover {
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 #333;
  background: #fffde7;
}

.emotion-btn-emoji {
  font-size: 24px;
  margin-bottom: 2px;
}

.emotion-btn-name {
  font-size: 0.7rem;
  font-weight: 600;
  color: #333;
}

/* 确认弹窗 */
.confirm-dialog-content {
  text-align: center;
  padding: 0.5rem 0;
}

.confirm-dialog-content p {
  margin-bottom: 1rem;
  color: #333;
  font-weight: 500;
}

.current-emotion {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.75rem;
  background: #f5f5f5;
  border-radius: 14px;
  border: 2px solid #333;
}

.current-emotion-emoji {
  font-size: 40px;
}

.current-emotion-name {
  font-size: 0.9rem;
  color: #666;
  font-weight: 600;
}

.confirm-dialog-footer {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
}

/* 通用按钮（手绘风） */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  padding: 0.5rem 1rem;
  font-size: 0.85rem;
  font-weight: 700;
  border: 2.5px solid #333;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.btn-primary {
  background: #81c784;
  color: #fff;
}

.btn-primary:hover {
  background: #66bb6a;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 #333;
}

.btn-secondary {
  background: #fff;
  color: #333;
}

.btn-secondary:hover {
  background: #f5f5f5;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 #333;
}

/* Element Plus Dialog 自定义 */
::deep(.kawaii-dialog) {
  border: 3px solid #333 !important;
  border-radius: 20px !important;
  box-shadow: 6px 6px 0 #333 !important;
}

::deep(.kawaii-dialog .el-dialog__header) {
  border-bottom: 2px solid #eee;
  padding: 1rem 1.25rem;
  font-weight: 800;
  color: #333;
  font-size: 1.1rem;
}

::deep(.kawaii-dialog .el-dialog__body) {
  padding: 1.25rem;
  color: #333;
}

::deep(.kawaii-dialog .el-dialog__footer) {
  border-top: 2px solid #eee;
  padding: 1rem;
}

::deep(.kawaii-dialog .el-button) {
  border: 2px solid #333 !important;
  border-radius: 10px !important;
  font-weight: 700;
  font-family: inherit;
}

::deep(.kawaii-dialog .el-button--primary) {
  background: #81c784 !important;
  color: #fff !important;
  border-color: #333 !important;
}

::deep(.kawaii-dialog .el-button--primary:hover) {
  background: #66bb6a !important;
}

::deep(.kawaii-dialog .el-button:not(.el-button--primary)) {
  background: #fff !important;
  color: #333 !important;
}

::deep(.kawaii-dialog .el-button:not(.el-button--primary):hover) {
  background: #f5f5f5 !important;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .home-page {
    min-height: calc(100vh - 60px);
    padding: 1rem;
    gap: 1rem;
  }

  .style-picker-section {
    max-width: 100%;
    padding: 0.85rem;
    border-radius: 16px;
    box-shadow: 3px 3px 0 #333;
  }

  .style-picker-label {
    font-size: 0.85rem;
  }

  .style-pickers {
    gap: 0.75rem;
  }

  .picker-item label {
    font-size: 0.7rem;
  }

  .color-input {
    width: 34px;
    height: 34px;
  }

  .flip-card {
    max-width: 100%;
    height: 420px;
  }

  .flip-card-front,
  .flip-card-back {
    padding: 1.25rem;
    border-radius: 20px;
  }

  .card-tip {
    font-size: 0.9rem;
    margin-bottom: 0.75rem;
  }

  .camera-container {
    height: 200px;
    border-radius: 14px;
  }

  .camera-icon {
    font-size: 48px;
  }

  .emotion-emoji {
    font-size: 60px;
  }

  .emotion-name {
    font-size: 1.2rem;
  }

  .result-tip {
    font-size: 0.85rem;
  }

  .bg-circle {
    display: none;
  }
}

@media (max-width: 480px) {
  .home-page {
    padding: 0.75rem;
    gap: 0.75rem;
  }

  .style-picker-section {
    padding: 0.75rem;
    border-width: 2px;
    box-shadow: 2px 2px 0 #333;
  }

  .style-picker-label {
    font-size: 0.8rem;
  }

  .color-input {
    width: 30px;
    height: 30px;
    border-radius: 10px;
  }

  .font-select {
    padding: 0.3rem 0.5rem;
    font-size: 0.75rem;
  }

  .flip-card {
    height: 380px;
  }

  .flip-card-front,
  .flip-card-back {
    padding: 1rem;
    border-radius: 16px;
    border-width: 2px;
    box-shadow: 4px 4px 0 #333;
  }

  .card-tip {
    font-size: 0.85rem;
    margin-bottom: 0.5rem;
  }

  .camera-container {
    height: 170px;
    border-radius: 12px;
    border-width: 2px;
  }

  .camera-icon {
    font-size: 40px;
  }

  .camera-controls {
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  .btn {
    padding: 0.4rem 0.85rem;
    font-size: 0.8rem;
    border-radius: 10px;
  }

  .assistant-section {
    padding: 0.5rem;
    border-radius: 12px;
  }

  .assistant-avatar {
    width: 40px;
    height: 40px;
  }

  .assistant-text {
    font-size: 0.75rem;
  }

  .result-container {
    margin-bottom: 1rem;
  }

  .emotion-emoji {
    font-size: 52px;
  }

  .emotion-name {
    font-size: 1.1rem;
  }

  .result-tip {
    font-size: 0.8rem;
    margin-bottom: 0.5rem;
  }

  .result-buttons {
    gap: 0.5rem;
  }

  .emotion-selector {
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem;
  }

  .emotion-btn {
    padding: 0.4rem;
    border-radius: 10px;
    border-width: 1.5px;
    box-shadow: 1px 1px 0 #333;
  }

  .emotion-btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 2px 2px 0 #333;
  }

  .emotion-btn-emoji {
    font-size: 20px;
  }

  .emotion-btn-name {
    font-size: 0.65rem;
  }
}

@media (max-width: 360px) {
  .flip-card {
    height: 340px;
  }

  .flip-card-front,
  .flip-card-back {
    padding: 0.85rem;
  }

  .camera-container {
    height: 150px;
  }

  .camera-icon {
    font-size: 36px;
  }

  .assistant-avatar {
    width: 36px;
    height: 36px;
  }

  .assistant-text {
    font-size: 0.7rem;
  }

  .emotion-emoji {
    font-size: 44px;
  }

  .emotion-name {
    font-size: 1rem;
  }
}
</style>