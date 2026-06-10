<template>
  <div class="auth-page">
    <div class="dot-bg"></div>
    <div class="sticker sticker-rainbow">🌈</div>
    <div class="sticker sticker-star">⭐</div>
    <div class="sticker sticker-heart">💖</div>
    <div class="sticker sticker-flower">🌸</div>
    <div class="sticker sticker-butterfly">🦋</div>

    <div class="auth-card">
      <div class="card-sticker-top">✨</div>
      <h1 class="form-title">创建账号</h1>
      <p class="form-subtitle">开启你的情绪之旅</p>

      <div class="input-group">
        <label class="input-label">
          <span class="label-icon">👤</span> 用户名
        </label>
        <input
          v-model="form.username"
          type="text"
          class="input"
          :class="{ 'input-error': errors.username }"
          placeholder="2-20位字母、中文或数字"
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
          placeholder="至少6位，包含字母和数字"
        />
        <span v-if="errors.password" class="error-text">{{ errors.password }}</span>
      </div>

      <div v-if="registerError" class="error-text mb-md">{{ registerError }}</div>

      <button class="btn btn-primary btn-block btn-lg" @click="handleRegister">
        <span class="btn-icon">🌟</span> 注册
      </button>

      <div class="divider">
        <span class="divider-text">或者</span>
      </div>

      <div class="form-footer">
        已有账号？<a @click="goToLogin">立即登录 ✨</a>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * 注册页面模块
 *
 * 核心功能：
 * 1. 用户名（2-20位字母/中文/数字）+ 密码（至少6位，含字母和数字）注册
 * 2. 前端正则验证 + 后端注册接口
 * 3. 注册成功后跳转登录页
 */

import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '../utils/api'

const router = useRouter()

// ========== 表单数据 ==========
const form = reactive({
  username: '',
  password: '',
})

/** 表单错误信息 */
const errors = reactive({
  username: '',
  password: '',
})

const registerError = ref('')

// ========== 表单验证 ==========

/**
 * 前端验证：
 * - 用户名：2-20位字母、中文或数字
 * - 密码：至少6位，必须包含字母和数字
 */
const validate = () => {
  errors.username = ''
  errors.password = ''
  let valid = true

  if (!form.username) {
    errors.username = '请输入用户名'
    valid = false
  } else if (!/^[a-zA-Z一-龥]{2,20}$/.test(form.username)) {
    errors.username = '用户名需要是2-20位字母、中文或数字'
    valid = false
  }

  if (!form.password) {
    errors.password = '请输入密码'
    valid = false
  } else if (!/^(?=.*[a-zA-Z])(?=.*\d).{6,}$/.test(form.password)) {
    errors.password = '密码至少6位，包含字母和数字'
    valid = false
  }

  return valid
}

// ========== 注册处理 ==========

/**
 * 处理注册按钮点击
 * 验证通过后调用 /auth/register 接口，成功后提示并跳转登录页
 */
const handleRegister = async () => {
  if (!validate()) return

  registerError.value = ''
  try {
    const response = await api.post('/auth/register', {
      username: form.username,
      password: form.password,
    }) as { success: boolean; data?: unknown; message?: string }

    if (response.success) {
      ElMessage.success('注册成功，请登录')
      router.push('/login')
    } else {
      registerError.value = response.message || '注册失败'
    }
  } catch (error) {
    registerError.value = (error as Error).message || '注册失败，请稍后再试'
  }
}

/** 跳转到登录页面 */
const goToLogin = () => {
  router.push('/login')
}
</script>

<script lang="ts">
export default {
  name: 'RegisterView',
}
</script>

<style scoped>
.auth-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #FAFAF7;
  position: relative;
  overflow: hidden;
}

.dot-bg {
  position: fixed;
  inset: 0;
  background-image: radial-gradient(#d4d0c8 1.5px, transparent 1.5px);
  background-size: 24px 24px;
  opacity: 0.5;
  z-index: 0;
}

.sticker {
  position: fixed;
  font-size: 2.2rem;
  z-index: 1;
  animation: floatSticker 7s ease-in-out infinite;
  filter: drop-shadow(2px 4px 6px rgba(0,0,0,0.1));
  pointer-events: none;
}

.sticker-rainbow { top: 10%; left: 8%; animation-delay: 0s; }
.sticker-star    { top: 18%; right: 10%; animation-delay: -2s; font-size: 1.8rem; }
.sticker-heart   { bottom: 20%; left: 10%; animation-delay: -4s; font-size: 1.8rem; }
.sticker-flower  { bottom: 12%; right: 8%; animation-delay: -1s; }
.sticker-butterfly { top: 55%; left: 5%; animation-delay: -3s; font-size: 1.6rem; }

@keyframes floatSticker {
  0%, 100% { transform: translate(0, 0) rotate(0deg); }
  25% { transform: translate(10px, -15px) rotate(8deg); }
  50% { transform: translate(-8px, 10px) rotate(-5deg); }
  75% { transform: translate(12px, 8px) rotate(5deg); }
}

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
  from { opacity: 0; transform: translateY(30px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.card-sticker-top {
  position: absolute;
  top: -18px;
  right: 24px;
  width: 44px;
  height: 44px;
  background: #ffe082;
  border: 3px solid #333;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
  box-shadow: 3px 3px 0 #333;
  animation: wiggle 3s ease-in-out infinite;
}

@keyframes wiggle {
  0%, 100% { transform: rotate(-3deg); }
  50% { transform: rotate(3deg); }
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
  background: repeating-linear-gradient(90deg, #ccc 0px, #ccc 4px, transparent 4px, transparent 8px);
  border-radius: 1px;
}

.divider-text {
  font-size: 0.75rem;
  color: #aaa;
  font-weight: 600;
}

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
  .sticker {
    font-size: 1.8rem;
  }

  .sticker-star,
  .sticker-heart {
    font-size: 1.4rem;
  }

  .sticker-butterfly {
    font-size: 1.2rem;
  }
}

@media (max-width: 480px) {
  .auth-page {
    padding: 0.5rem;
  }

  .auth-card {
    padding: 1.5rem;
    border-radius: 20px;
    box-shadow: 5px 5px 0 #333;
    margin: 1rem;
  }

  .sticker {
    font-size: 1.5rem;
  }

  .sticker-rainbow { top: 5%; left: 5%; }
  .sticker-star    { top: 12%; right: 5%; font-size: 1.2rem; }
  .sticker-heart   { bottom: 15%; left: 5%; font-size: 1.2rem; }
  .sticker-flower  { bottom: 10%; right: 5%; font-size: 1.3rem; }
  .sticker-butterfly { top: 45%; left: 3%; font-size: 1.1rem; }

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
