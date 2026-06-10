/**
 * 路由配置模块
 * 定义应用的所有页面路由及路由守卫
 */

import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 根路径重定向到登录页
    {
      path: '/',
      redirect: '/login',
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue'),
    },
    {
      path: '/home',
      name: 'home',
      component: () => import('../views/HomeView.vue'),
    },
    {
      path: '/chat',
      name: 'chat',
      component: () => import('../views/ChatView.vue'),
    },
    {
      path: '/calendar',
      name: 'calendar',
      component: () => import('../views/CalendarView.vue'),
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/ProfileView.vue'),
    },
  ],
})

/**
 * 路由守卫
 * - 未登录用户访问受保护路由时，跳转登录页
 * - 已登录用户访问登录/注册页时，跳转首页
 */
router.beforeEach((to, _from) => {
  // 不需要登录即可访问的路由
  const publicRoutes = ['/login', '/register']
  const user = localStorage.getItem('user')

  // 未登录且访问受保护路由 -> 重定向到登录页
  if (!user && !publicRoutes.includes(to.path)) {
    return '/login'
  }
  // 已登录且访问公开路由 -> 重定向到首页
  if (user && (to.path === '/login' || to.path === '/register')) {
    return '/home'
  }
})

export default router