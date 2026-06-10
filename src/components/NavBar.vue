<template>
  <nav class="nav-bar">
    <button
      v-for="item in navItems"
      :key="item.path"
      class="nav-item"
      :class="{ active: currentRoute === item.path }"
      @click="navigate(item.path)"
    >
      <van-icon :name="item.icon" class="nav-icon" />
      <span class="nav-label">{{ item.label }}</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Icon as VanIcon } from 'vant'

const router = useRouter()
const route = useRoute()

const navItems = [
  { path: '/home', label: '首页', icon: 'wap-home-o' },
  { path: '/chat', label: '聊天', icon: 'chat-o' },
  { path: '/calendar', label: '日历', icon: 'calendar-o' },
  { path: '/profile', label: '我的', icon: 'user-o' },
]

const currentRoute = computed(() => route.path)

const navigate = (path: string) => {
  router.push(path)
}
</script>

<style scoped>
.nav-bar {
  flex-shrink: 0;
  background: #fff;
  border-top: 3px solid #333;
  display: flex;
  justify-content: space-around;
  padding: 0.5rem 0;
  padding-bottom: env(safe-area-inset-bottom, 0.5rem);
  z-index: 100;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
}

.nav-bar::before {
  content: '';
  position: absolute;
  top: -3px;
  left: 0;
  right: 0;
  height: 3px;
  background: repeating-linear-gradient(
    90deg,
    #81c784 0px,
    #81c784 8px,
    #ffe082 8px,
    #ffe082 16px,
    #f48fb1 16px,
    #f48fb1 24px
  );
}

.nav-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  color: #888;
  text-decoration: none;
  font-size: 0.7rem;
  cursor: pointer;
  transition: all 0.2s ease;
  background: none;
  border: none;
  padding: 0.4rem 0.6rem;
  border-radius: 12px;
  position: relative;
}

.nav-item:hover {
  color: #333;
  background: #f5f5f5;
}

.nav-item.active {
  color: #81c784;
  background: #e8f5e9;
}

.nav-item.active::before {
  content: '';
  position: absolute;
  top: -3px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 3px;
  background: #81c784;
  border-radius: 0 0 2px 2px;
}

.nav-icon {
  font-size: 1.4rem;
  line-height: 1;
}

.nav-label {
  font-weight: 600;
}

/* ========== 响应式 ========== */
@media (max-width: 768px) {
  .nav-bar {
    padding: 0.4rem 0;
  }

  .nav-icon {
    font-size: 1.3rem;
  }

  .nav-label {
    font-size: 0.65rem;
  }

  .nav-item {
    padding: 0.35rem 0.5rem;
  }
}

@media (max-width: 480px) {
  .nav-bar {
    padding: 0.3rem 0;
  }

  .nav-icon {
    font-size: 1.2rem;
  }

  .nav-label {
    font-size: 0.6rem;
  }

  .nav-item {
    padding: 0.3rem 0.4rem;
  }

  .nav-item.active::before {
    width: 16px;
    height: 2px;
  }
}

@media (max-width: 360px) {
  .nav-icon {
    font-size: 1.1rem;
  }

  .nav-label {
    font-size: 0.55rem;
  }
}
</style>
