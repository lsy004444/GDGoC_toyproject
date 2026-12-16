import axios from 'axios'

declare module 'axios' {
  interface AxiosRequestConfig {
    requiresAuth?: boolean
  }
}

// 인증 API가 확정되면 토큰 공급자를 연결한다. 목 로그인 이메일은 토큰으로 사용하지 않는다.
export function createClient(baseURL: string | undefined, getToken: () => string | null) {
  const client = axios.create({ baseURL, timeout: 10000, allowAbsoluteUrls: false })
  client.interceptors.request.use(config => {
    config.headers.delete('Authorization')
    if (!config.requiresAuth) return config
    if (!baseURL || config.baseURL !== baseURL || /^([a-z]+:|[/\\]{2})/i.test(config.url ?? '')) {
      throw new Error('인증 요청의 API 주소를 확인해주세요.')
    }
    const token = getToken()
    if (!token) throw new Error('로그인이 필요합니다.')
    config.headers.set('Authorization', 'Bearer ' + token)
    return config
  })
  return client
}

export const api = createClient(import.meta.env.VITE_API_BASE_URL?.trim(), () => null)
