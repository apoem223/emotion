<template>
  <div class="profile-page">
    <!-- 背景装饰 -->
    <div class="bg-decor">
      <div class="bg-circle c1"></div>
      <div class="bg-circle c2"></div>
    </div>

    <!-- 用户信息头部 -->
    <div class="profile-header">
      <div class="avatar-section">
        <div class="avatar-wrapper" @click="triggerAvatarUpload">
          <img v-if="avatarUrl" :src="avatarUrl" alt="头像" class="avatar-img" />
          <div v-else class="avatar-placeholder">
            <span>{{ userStore.currentUser?.username?.charAt(0) || '用户' }}</span>
          </div>
          <div class="avatar-edit-overlay">
            <span>📷 编辑</span>
          </div>
        </div>
        <input
          ref="avatarInput"
          type="file"
          accept="image/*"
          style="display: none"
          @change="handleAvatarChange"
        />
      </div>
      <h2 class="username">✨ {{ userStore.currentUser?.username }}</h2>
    </div>

    <!-- 编辑表单 -->
    <div class="profile-form">
      <div class="input-group">
        <label class="input-label">👤 用户名</label>
        <input v-model="form.username" type="text" class="input" placeholder="请输入用户名" />
      </div>

      <div class="input-group">
        <label class="input-label">🔒 新密码</label>
        <input v-model="form.password" type="password" class="input" placeholder="留空则不修改密码" />
      </div>

      <div class="input-group">
        <label class="input-label">🔐 确认密码</label>
        <input
          v-model="form.confirmPassword"
          type="password"
          class="input"
          :class="{ 'input-error': form.password && form.password !== form.confirmPassword }"
          placeholder="请再次输入新密码"
        />
        <span v-if="form.password && form.password !== form.confirmPassword" class="error-text">
          ⚠️ 两次密码输入不一致
        </span>
      </div>

      <button class="btn btn-primary btn-block" @click="handleUpdateProfile">
        <span class="btn-icon">💾</span> 保存修改
      </button>
    </div>

    <!-- 情绪统计 -->
    <div class="emotion-stats-section">
      <h3 class="section-title">📊 情绪趋势</h3>
      <div class="chart-container">
        <canvas ref="lineChartCanvas"></canvas>
      </div>
      <div class="chart-container">
        <canvas ref="radarChartCanvas"></canvas>
      </div>
    </div>

    <!-- 操作按钮 -->
    <button class="btn btn-secondary btn-block logout-btn" @click="handleLogout">
      🚪 退出登录
    </button>

    <button class="btn btn-danger btn-block delete-btn" @click="handleDeleteAccount">
      🗑️ 删除账号
    </button>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Chart, registerables } from 'chart.js'
import api from '../utils/api'
import { useAuthStore } from '../stores/auth'
import type { User } from '../stores/auth'

Chart.register(...registerables)

const router = useRouter()
const userStore = useAuthStore()

const avatarInput = ref<HTMLInputElement | null>(null)
const avatarUrl = ref('')
const lineChartCanvas = ref<HTMLCanvasElement | null>(null)
const radarChartCanvas = ref<HTMLCanvasElement | null>(null)

const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
})

onMounted(() => {
  if (userStore.currentUser) {
    form.username = userStore.currentUser.username
    avatarUrl.value = userStore.currentUser.avatar || ''
  }
  fetchEmotionStats()
})

const emotionTypeMap: Record<string, number> = {
  neutral: 0,
  happy: 1,
  sad: 2,
  angry: 3,
  surprised: 4,
  fearful: 5,
  disgusted: 6,
  contempt: 7,
}

const fetchEmotionStats = async () => {
  try {
    const response = await api.get('/emotions/stats', {
      params: { userId: userStore.currentUser?.id, days: 30 },
    }) as { success: boolean; data?: Array<{ date: string; type: string }> }

    if (response.success && response.data && response.data.length > 0) {
      renderLineChart(response.data)
      renderRadarChart(response.data)
    }
  } catch (error) {
    console.error('Failed to fetch emotion stats:', error)
  }
}

const renderLineChart = (data: Array<{ date: string; type: string }>) => {
  if (!lineChartCanvas.value) return

  const labels = data.map(d => d.date.slice(5))
  const values = data.map(d => emotionTypeMap[d.type] ?? 0)

  new Chart(lineChartCanvas.value, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: '情绪指数',
        data: values,
        borderColor: '#81c784',
        backgroundColor: 'rgba(129, 199, 132, 0.1)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#81c784',
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 5,
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: {
          min: 0,
          max: 7,
          ticks: {
            color: '#888',
            callback: (value) => ['中性', '高兴', '悲伤', '愤怒', '惊讶', '恐惧', '厌恶', '轻蔑'][value as number] || '',
          },
        },
        x: { ticks: { color: '#888' } },
      },
    },
  })
}

const renderRadarChart = (data: Array<{ date: string; type: string }>) => {
  if (!radarChartCanvas.value) return

  const emotionCounts: Record<string, number> = {
    neutral: 0, happy: 0, sad: 0, angry: 0,
    surprised: 0, fearful: 0, disgusted: 0, contempt: 0,
  }

  data.forEach(d => {
    const count = emotionCounts[d.type]
    if (count !== undefined) {
      emotionCounts[d.type] = count + 1
    }
  })

  new Chart(radarChartCanvas.value!, {
    type: 'radar',
    data: {
      labels: ['中性', '高兴', '悲伤', '愤怒', '惊讶', '恐惧', '厌恶', '轻蔑'],
      datasets: [{
        label: '情绪分布',
        data: [
          emotionCounts.neutral,
          emotionCounts.happy,
          emotionCounts.sad,
          emotionCounts.angry,
          emotionCounts.surprised,
          emotionCounts.fearful,
          emotionCounts.disgusted,
          emotionCounts.contempt,
        ],
        borderColor: '#81c784',
        backgroundColor: 'rgba(129, 199, 132, 0.2)',
        pointBackgroundColor: '#81c784',
        pointBorderColor: '#fff',
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        r: {
          ticks: { color: '#888' },
          pointLabels: { color: '#666' },
          grid: { color: 'rgba(0, 0, 0, 0.1)' },
        },
      },
    },
  })
}

const handleDeleteAccount = () => {
  ElMessageBox.prompt('此操作不可恢复。请输入 "DELETE" 确认删除账号', '🗑️ 删除账号', {
    confirmButtonText: '确认删除',
    cancelButtonText: '取消',
    inputPattern: /^DELETE$/,
    inputErrorMessage: '请输入 DELETE 确认',
  }).then(async () => {
    try {
      await api.delete(`/users/${userStore.currentUser?.id}`) as { success: boolean }
      userStore.logout()
      router.push('/login')
      ElMessage.success('账号已删除')
    } catch {
      ElMessage.error('删除失败')
    }
  }).catch(() => {})
}

const triggerAvatarUpload = () => {
  avatarInput.value?.click()
}

const handleAvatarChange = async (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  const formData = new FormData()
  formData.append('avatar', file)

  try {
    const response = await api.post(`/users/${userStore.currentUser?.id}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }) as { success: boolean; data?: unknown; message?: string }

    if (response.success && response.data) {
      const data = response.data as { avatar?: string }
      avatarUrl.value = data.avatar ?? avatarUrl.value
      userStore.setUser(response.data as User)
      ElMessage.success('头像上传成功 📷')
    }
  } catch {
    ElMessage.error('头像上传失败')
  }
}

const handleUpdateProfile = async () => {
  if (!form.username) {
    ElMessage.warning('请输入用户名')
    return
  }

  if (form.password && form.password !== form.confirmPassword) {
    return
  }

  if (form.password && !/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/.test(form.password)) {
    ElMessage.warning('密码至少6位，包含字母和数字')
    return
  }

  try {
    const response = await api.put(`/users/${userStore.currentUser?.id}`, {
      username: form.username,
      password: form.password || undefined,
    }) as { success: boolean; data?: unknown; message?: string }

    if (response.success && response.data) {
      userStore.setUser(response.data as User)
      form.password = ''
      form.confirmPassword = ''
      ElMessage.success('修改成功 ✨')
    }
  } catch (error) {
    ElMessage.error((error as Error).message || '修改失败')
  }
}

const handleLogout = () => {
  userStore.logout()
  router.push('/login')
}
</script>

<style scoped>
.profile-page {
  padding: 1rem;
  padding-bottom: 5rem;
  max-width: 500px;
  margin: 0 auto;
  position: relative;
  overflow: visible;
  min-height: 100vh;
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
  width: 220px;
  height: 220px;
  background: #f48fb1;
  top: -60px;
  right: -60px;
}

.c2 {
  width: 180px;
  height: 180px;
  background: #81c784;
  bottom: 300px;
  left: -50px;
}

/* 用户头部 */
.profile-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem;
  background: #fff;
  border: 3px solid #333;
  border-radius: 20px;
  box-shadow: 4px 4px 0 #333;
  margin-bottom: 1rem;
  position: relative;
  z-index: 1;
  animation: cardAppear 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes cardAppear {
  from { opacity: 0; transform: translateY(15px); }
  to { opacity: 1; transform: translateY(0); }
}

.avatar-section {
  margin-bottom: 0.75rem;
}

.avatar-wrapper {
  position: relative;
  cursor: pointer;
}

.avatar-placeholder {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: #ffe082;
  border: 3px solid #333;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 2.5rem;
  font-weight: 800;
  color: #333;
  box-shadow: 3px 3px 0 #333;
}

.avatar-img {
  width: 100px;
  height: 100px;
  border-radius: 50%;
  object-fit: cover;
  border: 3px solid #333;
  box-shadow: 3px 3px 0 #333;
}

.avatar-edit-overlay {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  text-align: center;
  padding: 0.3rem;
  border-radius: 0 0 50px 50px;
  font-size: 0.7rem;
  font-weight: 600;
}

.username {
  font-size: 1.2rem;
  font-weight: 800;
  color: #333;
}

/* 表单 */
.profile-form {
  background: #fff;
  border: 3px solid #333;
  border-radius: 20px;
  padding: 1.5rem;
  box-shadow: 4px 4px 0 #333;
  margin-bottom: 1rem;
  position: relative;
  z-index: 1;
}

.input-group {
  margin-bottom: 1rem;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.85rem;
  font-weight: 700;
  margin-bottom: 0.4rem;
  color: #333;
}

.input {
  width: 100%;
  padding: 0.7rem 0.9rem;
  border: 2.5px solid #333;
  border-radius: 12px;
  font-size: 0.9rem;
  background: #fff;
  color: #333;
  font-family: inherit;
  transition: all 0.2s ease;
}

.input:focus {
  outline: none;
  border-color: #81c784;
  box-shadow: 2px 2px 0 #81c784;
}

.input::placeholder {
  color: #bbb;
}

.input-error {
  border-color: #e53935;
  background: #ffebee;
}

.error-text {
  font-size: 0.75rem;
  color: #e53935;
  margin-top: 0.3rem;
  font-weight: 600;
}

/* 按钮 */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  padding: 0.6rem 1rem;
  font-size: 0.9rem;
  font-weight: 700;
  border: 2.5px solid #333;
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.btn-icon {
  font-size: 1rem;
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

.btn-block {
  width: 100%;
}

.logout-btn {
  color: #666;
  border-color: #ccc;
  margin-top: 1rem;
}

.logout-btn:hover {
  background: #f5f5f5;
  color: #333;
  border-color: #333;
}

.btn-danger {
  background: #ef5350;
  color: #fff;
}

.btn-danger:hover {
  background: #e53935;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 #333;
}

.delete-btn {
  margin-top: 0.75rem;
}

/* 情绪统计 */
.emotion-stats-section {
  margin-top: 1rem;
  padding: 1.25rem;
  background: #fff;
  border: 3px solid #333;
  border-radius: 20px;
  box-shadow: 4px 4px 0 #333;
  position: relative;
  z-index: 1;
}

.section-title {
  font-size: 1rem;
  font-weight: 800;
  margin-bottom: 1rem;
  color: #333;
}

.chart-container {
  height: 180px;
  margin-bottom: 0.75rem;
  background: #fafaf7;
  border-radius: 12px;
  padding: 0.5rem;
  border: 2px solid #eee;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .profile-page {
    padding: 0.75rem;
    max-width: 100%;
  }

  .profile-header {
    padding: 1.25rem;
    border-radius: 16px;
    box-shadow: 3px 3px 0 #333;
    margin-bottom: 0.75rem;
  }

  .avatar-placeholder,
  .avatar-img {
    width: 90px;
    height: 90px;
    font-size: 2.2rem;
  }

  .username {
    font-size: 1.1rem;
  }

  .profile-form {
    padding: 1.25rem;
    border-radius: 16px;
    box-shadow: 3px 3px 0 #333;
    margin-bottom: 0.75rem;
  }

  .input-group {
    margin-bottom: 0.85rem;
  }

  .input {
    padding: 0.6rem 0.85rem;
    font-size: 0.85rem;
  }

  .btn {
    padding: 0.5rem 0.85rem;
    font-size: 0.85rem;
  }

  .emotion-stats-section {
    padding: 1rem;
    border-radius: 16px;
    box-shadow: 3px 3px 0 #333;
    margin-top: 0.75rem;
  }

  .section-title {
    font-size: 0.95rem;
    margin-bottom: 0.75rem;
  }

  .chart-container {
    height: 160px;
    border-radius: 10px;
  }

  .logout-btn,
  .delete-btn {
    margin-top: 0.75rem;
  }

  .bg-circle {
    display: none;
  }
}

@media (max-width: 480px) {
  .profile-page {
    padding: 0.5rem;
  }

  .profile-header {
    padding: 1rem;
    border-width: 2px;
    box-shadow: 2px 2px 0 #333;
    margin-bottom: 0.5rem;
  }

  .avatar-placeholder,
  .avatar-img {
    width: 80px;
    height: 80px;
    font-size: 2rem;
    border-width: 2px;
    box-shadow: 2px 2px 0 #333;
  }

  .avatar-edit-overlay {
    font-size: 0.65rem;
    padding: 0.25rem;
  }

  .username {
    font-size: 1rem;
  }

  .profile-form {
    padding: 1rem;
    border-width: 2px;
    border-radius: 14px;
    box-shadow: 2px 2px 0 #333;
    margin-bottom: 0.5rem;
  }

  .input-group {
    margin-bottom: 0.75rem;
  }

  .input-label {
    font-size: 0.8rem;
    margin-bottom: 0.3rem;
  }

  .input {
    padding: 0.55rem 0.75rem;
    font-size: 0.85rem;
    border-radius: 10px;
    border-width: 2px;
  }

  .btn {
    padding: 0.45rem 0.75rem;
    font-size: 0.8rem;
    border-radius: 10px;
    border-width: 2px;
  }

  .btn-icon {
    font-size: 0.9rem;
  }

  .emotion-stats-section {
    padding: 0.85rem;
    border-width: 2px;
    border-radius: 14px;
    box-shadow: 2px 2px 0 #333;
    margin-top: 0.5rem;
  }

  .section-title {
    font-size: 0.9rem;
    margin-bottom: 0.5rem;
  }

  .chart-container {
    height: 140px;
    margin-bottom: 0.5rem;
    border-radius: 8px;
  }

  .logout-btn,
  .delete-btn {
    margin-top: 0.5rem;
  }
}

@media (max-width: 360px) {
  .avatar-placeholder,
  .avatar-img {
    width: 70px;
    height: 70px;
    font-size: 1.8rem;
  }

  .username {
    font-size: 0.95rem;
  }

  .input {
    padding: 0.5rem 0.65rem;
    font-size: 0.8rem;
  }

  .btn {
    padding: 0.4rem 0.65rem;
    font-size: 0.75rem;
  }

  .chart-container {
    height: 120px;
  }
}
</style>
