/**
 * 认证状态管理模块 (Pinia Store)
 * 负责用户登录状态、Token 和用户信息的全局管理
 * 数据持久化到 localStorage，页面刷新后状态不丢失
 */

import { defineStore } from 'pinia'

/** 用户信息接口 */
export interface User {
  id: number
  username: string
  avatar?: string
}

/** 认证状态接口 */
interface AuthState {
  user: User | null
  token: string | null
}

/**
 * 认证状态管理 Store
 * - 从 localStorage 恢复登录状态
 * - 提供 login/logout action
 */
export const useAuthStore = defineStore('auth', {
  //初始化时尝试从 localStorage 恢复用户数据
  state: (): AuthState => ({
    user: localStorage.getItem('user')
      ? JSON.parse(localStorage.getItem('user')!)
      : null,
    token: localStorage.getItem('token') || null,
  }),

  getters: {
    // 是否已登录
    isLoggedIn: (state) => !!state.user,
    // 获取当前用户信息
    currentUser: (state) => state.user,
  },

  actions: {
    /**
     * 设置登录用户信息
     * @param user - 用户对象
     * @param token - 可选的 JWT Token
     */
    setUser(user: User, token?: string) {
      this.user = user
      if (token) {
        this.token = token
        localStorage.setItem('token', token)
      }
      localStorage.setItem('user', JSON.stringify(user))
    },

    /**
     * 清除登录状态（退出登录）
     */
    logout() {
      this.user = null
      this.token = null
      localStorage.removeItem('user')
      localStorage.removeItem('token')
    },
  },
})