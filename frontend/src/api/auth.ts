import { isAxiosError } from 'axios'
import { api, unwrap, type ApiResponse } from './client'
import type { CampusCode, LoginResult } from './session'

type Signup = { email: string; password: string; nickname: string; campus: CampusCode; agreeTerms: boolean; agreePrivacy: boolean }

async function post<T>(path: string, payload: object) {
  return unwrap((await api.post<ApiResponse<T>>(path, payload)).data)
}

export const sendEmail = (email: string) =>
  post<{ expiresInSec: number; resendAfterSec: number }>('/auth/email/send', { email })
export const verifyEmail = (email: string, code: string) =>
  post<{ verified: boolean }>('/auth/email/verify', { email, code })
export const signup = (data: Signup) => post<{ userId: number; point: number }>('/auth/signup', data)
export const login = (email: string, password: string) => post<LoginResult>('/auth/login', { email, password })

export async function available(nickname: string) {
  const result = await api.get<ApiResponse<{ available: boolean }>>('/users/nickname-check', { params: { nickname } })
  return unwrap(result.data).available
}

export function authError(error: unknown) {
  if (isAxiosError(error)) {
    const body = error.response?.data
    if (body?.code === 'CODE_EXPIRED') return '인증코드가 만료됐어요. 재발송해 주세요.'
    if (body?.code === 'TOO_MANY_REQUESTS') return '발송 후 60초가 지나면 다시 시도해주세요.'
    if (typeof body?.message === 'string') return body.message
    return '서버 연결을 확인한 뒤 다시 시도해주세요.'
  }
  return error instanceof Error ? error.message : '요청을 처리하지 못했어요.'
}
