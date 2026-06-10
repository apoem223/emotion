<template>
  <div class="auth-page">
    <!-- 点状背景 -->
    <div class="dot-bg"></div>

    <!-- 浮动装饰贴纸 -->
    <div class="sticker sticker-rainbow">🌈</div>
    <div class="sticker sticker-star">⭐</div>
    <div class="sticker sticker-heart">💖</div>
    <div class="sticker sticker-cloud">☁️</div>
    <div class="sticker sticker-music">🎵</div>

    <!-- 公告栏切换按钮 -->
    <button class="sidebar-toggle" @click="toggleSidebar" :class="{ active: sidebarOpen }">
      <span class="toggle-line"></span>
      <span class="toggle-line"></span>
      <span class="toggle-line"></span>
    </button>

    <!-- 左侧公告栏 -->
    <div class="auth-announcement" :class="{ open: sidebarOpen }">
      <div class="announcement-content">
        <div class="announcement-header">
          <div class="logo-badge">😊</div>
          <h1 class="announcement-title">心晴日志</h1>
          <p class="announcement-subtitle">记录情绪 · 倾听内心 · 陪伴成长</p>
        </div>

        <div class="feature-list">
          <div class="feature-item" v-for="(item, i) in features" :key="i" :style="{ animationDelay: (i * 0.15 + 0.3) + 's' }">
            <div class="feature-sticker">
              <van-icon :name="item.icon" />
            </div>
            <div class="feature-text">
              <div class="feature-name">{{ item.name }}</div>
              <div class="feature-desc">{{ item.desc }}</div>
            </div>
          </div>
        </div>

        <div class="announcement-footer">
          <div class="footer-sticker">🌟</div>
          <p>让每一天都充满阳光</p>
        </div>
      </div>
    </div>

    <!-- 遮罩层 -->
    <div class="sidebar-overlay" :class="{ show: sidebarOpen }" @click="toggleSidebar"></div>

    <!-- 登录卡片 -->
    <div class="auth-card">
      <div class="card-sticker card-sticker-top">🔑</div>
        <h1 class="form-title">欢迎回来！</h1>
        <p class="form-subtitle">登录你的情绪空间</p>

        <div class="input-group">
          <label class="input-label">
            <span class="label-icon">👤</span> 用户名
          </label>
          <input
            v-model="form.username"
            type="text"
            class="input"
            :class="{ 'input-error': errors.username }"
            placeholder="请输入用户名"
          />
          <span v-if="errors.username" class="error-text">{{ errors.username }}</span>
        </div>

        <div class="input-group">
          <label class="input-label">
            <span class="label-icon">🔒</span> 密码
          </label>
          <input
            v-model="form.password"
            type="password"
            class="input"
            :class="{ 'input-error': errors.password }"
            placeholder="请输入密码"
          />
          <span v-if="errors.password" class="error-text">{{ errors.password }}</span>
        </div>

        <div v-if="loginError" class="error-text mb-md">{{ loginError }}</div>

        <button class="btn btn-primary btn-block btn-lg" @click="handleLogin">
          <span class="btn-icon">🚀</span> 登录
        </button>

        <div class="divider">
          <span class="divider-text">或者</span>
        </div>

        <div class="form-footer">
          还没有账号？<a @click="goToRegister">立即注册 ✨</a>
        </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 登录页面模块
 *
 * 核心功能：
 * 1. 用户名 + 密码登录
 * 2. 表单前端验证（非空校验）
 * 3. 登录成功后写入 Pinia auth store 并跳转首页
 * 4. 左侧可滑出的功能介绍公告栏
 */

import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Icon as VanIcon } from 'vant'
import api from '../utils/api'
import { useAuthStore } from '../stores/auth'
import type { User } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

// ========== 侧边栏状态 ==========
const sidebarOpen = ref(false)

/** 功能介绍列表（展示在左侧公告栏） */
const features = [
  { icon: 'home-o', name: '首页', desc: '记录每日情绪，了解自己的心情变化' },
  { icon: 'calendar-o', name: '日历', desc: '查看历史情绪，追踪情绪波动趋势' },
  { icon: 'chat-o', name: '聊天', desc: '与AI助手对话，获得情感支持和建议' },
  { icon: 'user-o', name: '我的', desc: '管理个人信息，查看情绪报告' },
]

// ========== 表单数据 ==========
const form = reactive({
  username: '',
  password: '',
})

/** 表单错误信息（按字段分别存储） */
const errors = reactive({
  username: '',
  password: '',
})

const loginError = ref('')

// ========== 侧边栏操作 ==========
/** 切换左侧公告栏的展开/收起状态 */
const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
}

// ========== 表单验证 ==========

/**
 * 前端表单验证
 * @returns验证是否通过
 */
const validate = () => {
  errors.username = ''
  errors.password = ''
  let valid = true

  if (!form.username) {
    errors.username = '请输入用户名'
    valid = false
  }

  if (!form.password) {
    errors.password = '请输入密码'
    valid = false
  }

  return valid
}

// ========== 登录处理 ==========

/**
 * 处理登录按钮点击
 * 验证通过后调用 /auth/login 接口，成功后写入 auth store 并跳转首页
 */
const handleLogin = async () => {
  if (!validate()) return

  loginError.value = ''
  try {
    const response = await api.post('/auth/login', {
      username: form.username,
      password: form.password,
    }) as { success: boolean; data?: User; message?: string }

    if (response.success && response.data) {
      authStore.setUser(response.data)
      router.push('/home')
    } else {
      loginError.value = response.message || '登录失败'
    }
  } catch (error) {
    loginError.value = (error as Error).message || '登录失败，请稍后再试'
  }
}

/** 跳转到注册页面 */
const goToRegister = () => {
  router.push('/register')
}
</script>

<script lang="ts">
export default {
  name: 'LoginView',
}
</script>

<style scoped>
/* ========== 基础页面 ========== */
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #FAFAF7;
  position: relative;
  overflow: hidden;
}

/* 点状背景（手绘感） */
.dot-bg {
  position: fixed;
  inset: 0;
  background-image: radial-gradient(#d4d0c8 1.5px, transparent 1.5px);
  background-size: 24px 24px;
  opacity: 0.5;
  z-index: 0;
}

/* ========== 浮动装饰贴纸 ========== */
.sticker {
  position: fixed;
  font-size: 2.5rem;
  z-index: 1;
  animation: floatSticker 6s ease-in-out infinite;
  filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.1));
  pointer-events: none;
}

.sticker-rainbow { top: 8%; left: 55%; animation-delay: 0s; }
.sticker-star    { top: 20%; right: 8%; animation-delay: -1.5s; font-size: 2rem; }
.sticker-heart   { bottom: 15%; left: 52%; animation-delay: -3s; font-size: 2rem; }
.sticker-cloud   { top: 60%; right: 5%; animation-delay: -4.5s; }
.sticker-music   { bottom: 25%; left: 50%; animation-delay: -2s; font-size: 1.8rem; }

@keyframes floatSticker {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(8px, -12px) rotate(5deg); }
  50% { transform: translate(-5px, 8px) rotate(-3deg); }
  75% { transform: translate(10px, 5px) rotate(3deg); }
}

/* ========== 侧边栏切换按钮 ========== */
.sidebar-toggle {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 200;
  width: 48px;
  height: 48px;
  border-radius: 16px;
  border: 2px solid #333;
  background: #fff;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  cursor: pointer;
  box-shadow: 4px 4px 0 #333;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.sidebar-toggle:hover {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 #333;
}

.sidebar-toggle.active {
  transform: translate(2px, 2px);
  box-shadow: 2px 2px 0 #333;
  background: #ffe082;
}

.toggle-line {
  display: block;
  width: 22px;
  height: 3px;
  background: #333;
  border-radius: 2px;
  transition: all 0.3s ease;
}

.sidebar-toggle.active .toggle-line:nth-child(1) {
  transform: rotate(45deg) translate(5px, 5px);
}
.sidebar-toggle.active .toggle-line:nth-child(2) {
  opacity: 0;
}
.sidebar-toggle.active .toggle-line:nth-child(3) {
  transform: rotate(-45deg) translate(6px, -6px);
}

/* ========== 左侧公告栏（可滑动） ========== */
.auth-announcement {
  position: fixed;
  left: 0;
  top: 0;
  bottom: 0;
  width: 380px;
  max-width: 85vw;
  background: #fff;
  border-right: 3px solid #333;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  z-index: 150;
  transform: translateX(-100%);
  transition: transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 8px 0 30px rgba(0,0,0,0.15);
}

.auth-announcement.open {
  transform: translateX(0);
}

/* 公告栏内部点状背景 */
.auth-announcement::before {
  content: '';
  position: absolute;
  inset: 12px;
  border: 2px dashed #e0dcd3;
  border-radius: 20px;
  pointer-events: none;
}

.announcement-content {
  position: relative;
  z-index: 2;
  width: 100%;
}

.announcement-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.logo-badge {
  width: 64px;
  height: 64px;
  margin: 0 auto 0.75rem;
  background: #ffe082;
  border: 3px solid #333;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 2rem;
  box-shadow: 4px 4px 0 #333;
  animation: wiggle 3s ease-in-out infinite;
}

@keyframes wiggle {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(3deg); }
}

.announcement-title {
  font-size: 1.6rem;
  font-weight: 800;
  color: #333;
  margin-bottom: 0.25rem;
  letter-spacing: 1px;
}

.announcement-subtitle {
  font-size: 0.85rem;
  color: #888;
  font-weight: 500;
}

/* 特征列表 */
.feature-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  background: #fff;
  padding: 0.75rem 1rem;
  border-radius: 16px;
  border: 2px solid #333;
  box-shadow: 3px 3px 0 #333;
  opacity: 0;
  transform: translateX(-20px);
  animation: slideInItem 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
}

@keyframes slideInItem {
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.feature-sticker {
  width: 40px;
  height: 40px;
  background: #e8f5e9;
  border: 2px solid #333;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  flex-shrink: 0;
}

.feature-name {
  font-weight: 700;
  font-size: 0.95rem;
  color: #333;
}

.feature-desc {
  font-size: 0.75rem;
  color: #888;
  margin-top: 2px;
}

.announcement-footer {
  text-align: center;
  padding-top: 0.5rem;
}

.footer-sticker {
  font-size: 1.5rem;
  margin-bottom: 0.25rem;
  animation: spin 4s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.announcement-footer p {
  font-size: 0.8rem;
  color: #aaa;
  font-weight: 500;
}

/* ========== 遮罩层 ========== */
.sidebar-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.2);
  z-index: 140;
  opacity: 0;
  visibility: hidden;
  transition: all 0.4s ease;
}

.sidebar-overlay.show {
  opacity: 1;
  visibility: visible;
}

/* ========== 登录卡片 ========== */
.auth-card {
  width: 100%;
  max-width: 380px;
  padding: 2rem;
  background: #fff;
  border: 3px solid #333;
  border-radius: 24px;
  box-shadow: 8px 8px 0 #333;
  position: relative;
  z-index: 10;
  animation: cardAppear 0.7s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes cardAppear {
  from {
    opacity: 0;
    transform: translateY(30px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.card-sticker-top {
  position: absolute;
  top: -20px;
  right: 24px;
  width: 48px;
  height: 48px;
  background: #fff59d;
  border: 3px solid #333;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  box-shadow: 3px 3px 0 #333;
  animation: wiggle 3s ease-in-out infinite;
}

.form-title {
  font-size: 1.5rem;
  font-weight: 800;
  text-align: center;
  margin-bottom: 0.25rem;
  color: #333;
  letter-spacing: 0.5px;
}

.form-subtitle {
  text-align: center;
  font-size: 0.85rem;
  color: #999;
  margin-bottom: 1.5rem;
  font-weight: 500;
}

/* ========== 输入框 ========== */
.input-group {
  margin-bottom: 1rem;
}

.input-label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.85rem;
  font-weight: 700;
  margin-bottom: 0.4rem;
  color: #333;
}

.label-icon {
  font-size: 1rem;
}

.input {
  width: 100%;
  padding: 0.75rem 1rem;
  font-size: 0.95rem;
  border: 2.5px solid #333;
  border-radius: 14px;
  background: #fff;
  color: #333;
  transition: all 0.2s ease;
  outline: none;
  font-family: inherit;
}

.input:focus {
  background: #fffde7;
  box-shadow: 3px 3px 0 #333;
  transform: translate(-1px, -1px);
}

.input::placeholder {
  color: #bbb;
  font-weight: 400;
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
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.error-text::before {
  content: '⚠️';
}

.mb-md {
  margin-bottom: 0.75rem;
}

/* ========== 按钮 ========== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.6rem 1rem;
  font-size: 0.9rem;
  font-weight: 700;
  border: 2.5px solid #333;
  border-radius: 14px;
  cursor: pointer;
  transition: all 0.15s ease;
  font-family: inherit;
}

.btn-icon {
  font-size: 1.1rem;
}

.btn-primary {
  background: #81c784;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.2);
}

.btn-primary:hover {
  background: #66bb6a;
  transform: translate(-2px, -2px);
  box-shadow: 4px 4px 0 #333;
}

.btn-primary:active {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 #333;
}

.btn-block {
  width: 100%;
}

.btn-lg {
  padding: 0.85rem 1.25rem;
  font-size: 1rem;
}

/* ========== 分割线 ========== */
.divider {
  display: flex;
  align-items: center;
  margin: 1.25rem 0;
  gap: 0.75rem;
}

.divider::before,
.divider::after {
  content: '';
  flex: 1;
  height: 2px;
  background: repeating-linear-gradient(
    90deg,
    #ccc 0px,
    #ccc 4px,
    transparent 4px,
    transparent 8px
  );
  border-radius: 1px;
}

.divider-text {
  font-size: 0.75rem;
  color: #aaa;
  font-weight: 600;
}

/* ========== 底部链接 ========== */
.form-footer {
  text-align: center;
  font-size: 0.85rem;
  color: #888;
  font-weight: 500;
}

.form-footer a {
  color: #333;
  font-weight: 700;
  text-decoration: underline;
  text-decoration-style: wavy;
  text-underline-offset: 3px;
  cursor: pointer;
  transition: color 0.2s ease;
}

.form-footer a:hover {
  color: #66bb6a;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .auth-announcement {
    width: 320px;
    max-width: 85vw;
  }

  .announcement-header {
    margin-bottom: 1rem;
  }

  .logo-badge {
    width: 52px;
    height: 52px;
    font-size: 1.6rem;
  }

  .announcement-title {
    font-size: 1.3rem;
  }

  .feature-item {
    padding: 0.5rem 0.75rem;
  }

  .feature-sticker {
    width: 32px;
    height: 32px;
    font-size: 1rem;
  }

  .feature-name {
    font-size: 0.85rem;
  }

  .feature-desc {
    font-size: 0.7rem;
  }

  .sticker {
    font-size: 1.8rem;
  }

  .sticker-star,
  .sticker-heart,
  .sticker-music {
    font-size: 1.4rem;
  }

  .sidebar-toggle {
    width: 42px;
    height: 42px;
    top: 15px;
    left: 15px;
  }
}

@media (max-width: 480px) {
  .auth-card {
    padding: 1.5rem;
    border-radius: 20px;
    box-shadow: 5px 5px 0 #333;
    margin: 1rem;
  }

  .auth-page {
    padding: 0.5rem;
  }

  .sticker {
    font-size: 1.5rem;
  }

  .sticker-rainbow { top: 5%; left: 50%; }
  .sticker-star    { top: 15%; right: 5%; font-size: 1.2rem; }
  .sticker-heart   { bottom: 10%; left: 45%; font-size: 1.2rem; }
  .sticker-cloud   { top: 50%; right: 3%; font-size: 1.3rem; }
  .sticker-music   { bottom: 18%; left: 45%; font-size: 1.1rem; }

  .auth-announcement {
    width: 280px;
    padding: 1.5rem;
  }

  .announcement-title {
    font-size: 1.1rem;
  }

  .announcement-subtitle {
    font-size: 0.75rem;
  }

  .logo-badge {
    width: 48px;
    height: 48px;
    font-size: 1.4rem;
  }

  .card-sticker-top {
    width: 40px;
    height: 40px;
    top: -16px;
    right: 20px;
    font-size: 1.2rem;
  }

  .form-title {
    font-size: 1.3rem;
  }

  .form-subtitle {
    font-size: 0.8rem;
    margin-bottom: 1rem;
  }

  .input-group {
    margin-bottom: 0.75rem;
  }

  .input {
    padding: 0.6rem 0.85rem;
    font-size: 0.9rem;
  }

  .btn-lg {
    padding: 0.7rem 1rem;
    font-size: 0.9rem;
  }

  .divider {
    margin: 1rem 0;
  }

  .form-footer {
    font-size: 0.8rem;
  }

  .toggle-line {
    width: 18px;
    height: 2.5px;
  }
}

@media (max-width: 360px) {
  .auth-card {
    padding: 1.25rem;
    border-radius: 16px;
    box-shadow: 4px 4px 0 #333;
  }

  .form-title {
    font-size: 1.2rem;
  }

  .input {
    padding: 0.5rem 0.75rem;
    font-size: 0.85rem;
    border-radius: 12px;
  }

  .btn-lg {
    padding: 0.6rem 0.85rem;
    font-size: 0.85rem;
    border-radius: 12px;
  }
}
</style>
