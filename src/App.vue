<script setup lang="ts">
import { RouterView, useRouter, useRoute } from 'vue-router'
import { computed, onMounted } from 'vue'
import { useAuthStore } from './stores/auth'
import NavBar from './components/NavBar.vue'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

const publicRoutes = ['/login', '/register']

const showNavBar = computed(() => {
  return authStore.isLoggedIn && !publicRoutes.includes(route.path)
})

onMounted(() => {
  if (!authStore.isLoggedIn && !publicRoutes.includes(route.path)) {
    router.push('/login')
  }
})
</script>

<template>
  <div class="app-container">
    <div class="main-content">
      <RouterView />
    </div>
    <NavBar v-if="showNavBar" />
  </div>
</template>

<style>
@import './css/common.css';

*, html, body {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  height: 100%;
  overflow: auto;
}

#app {
  height: 100%;
  overflow: auto;
}

.app-container {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.main-content {
  flex: 1;
  overflow: auto;
  padding-bottom: 4rem;
}
</style>