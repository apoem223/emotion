/**
 * API 请求工具模块
 * 基于 axios封装，统一处理请求拦截器、响应拦截器和错误处理
 */

import axios from 'axios'

/**
 * API 响应数据结构约定
 * @template T - data字段的类型
 */
export interface ApiResponse<T = unknown> {
  success: boolean
  message?: string
  data?: T
}

// 创建 axios 实例，配置基础URL和超时时间
const api = axios.create({
  baseURL: '/api',
  timeout: 120000, // AI 响应可能较慢，设置 2 分钟超时
})

/**
 * 请求拦截器
 * - 自动携带 JWT Token
 * - 自动设置 Content-Type（非 FormData 时设为 application/json）
 */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  // FormData 不需要手动设置 Content-Type，axios 会自动添加正确的 multipart/form-data 和 boundary
  if (config.data instanceof FormData) {
    // 让 axios 自动处理
  } else {
    config.headers['Content-Type'] = 'application/json'
  }
  return config
})

/**
 * 响应拦截器
 * - 统一返回 response.data，便于调用方直接使用
 * - 统一处理错误日志
 */
api.interceptors.response.use(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (response: any) => response.data as any,
  (error) => {
    console.error('API Error:', error)
    return Promise.reject(error)
  }
)

export default api