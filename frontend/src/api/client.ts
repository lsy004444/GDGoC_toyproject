import { readSession } from './session'
import axios from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    requiresAuth?: boolean
  }
}

export function createClient(baseURL: string | undefined, getToken: () => string | null) {
  const client = axios.create({ baseURL, timeout: 10000, allowAbsoluteUrls: false })
  client.interceptors.request.use(config => {
    if (!baseURL) throw new Error('VITE_API_BASE_URL 설정을 확인해주세요.')
    config.headers.delete('Authorization')
    if (!config.requiresAuth) return config
    if (config.baseURL !== baseURL || /^([a-z]+:|[/\\]{2})/i.test(config.url ?? '')) {
      throw new Error('인증 요청의 API 주소를 확인해주세요.')
    }
    const token = getToken()
    if (!token) throw new Error('로그인이 필요합니다.')
    config.headers.set('Authorization', 'Bearer ' + token)
    return config
  })
  return client
}

export const api = createClient(import.meta.env.VITE_API_BASE_URL?.trim(), () => readSession()?.accessToken ?? null)

export type ApiResponse<T> = { success: true; data: T } | { success: false; code: string; message: string }
export function unwrap<T>(body: ApiResponse<T>): T {
  if (body?.success !== true) throw new Error(body?.message || '응답 형식을 확인해주세요.')
  return body.data
}
