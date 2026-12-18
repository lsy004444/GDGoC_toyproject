import type { Campus } from '../mocks/listings'

export const remoteAuth = import.meta.env.VITE_AUTH_SOURCE === 'api'
export const campusCode = { sujeong: 'SUJEONG', woonjeong: 'UNJEONG' } as const
export type CampusCode = typeof campusCode[Campus['id']]
export function campusId(code: CampusCode): Campus['id'] {
  if (code === 'SUJEONG') return 'sujeong'
  if (code === 'UNJEONG') return 'woonjeong'
  throw new Error('알 수 없는 캠퍼스입니다.')
}

export type LoginResult = {
  accessToken: string
  expiresInSec: number
  user: { userId: number; nickname: string; campus: CampusCode; point: number }
}
type Session = LoginResult & { email: string; expires: number }
const key = 'daebang.session.' + import.meta.env.VITE_API_BASE_URL?.trim()

export function clearSession() {
  sessionStorage.removeItem(key)
  localStorage.removeItem(key)
}

export function readSession(): Session | null {
  if (!remoteAuth) return null
  for (const store of [sessionStorage, localStorage]) {
    const raw = store.getItem(key)
    if (!raw) continue
    try {
      const value: Session = JSON.parse(raw)
      if (value.accessToken && value.expires > Date.now() && value.user?.nickname && value.email) {
        campusId(value.user.campus)
        return value
      }
    } catch {
      // 잘못된 세션은 폐기한다.
    }
    store.removeItem(key)
  }
  return null
}

export function saveSession(email: string, result: LoginResult, keep: boolean) {
  if (!result.accessToken || !result.user?.nickname || !(result.expiresInSec > 0)) throw new Error('로그인 응답을 확인해주세요.')
  const campus = campusId(result.user.campus)
  clearSession()
  const store = keep ? localStorage : sessionStorage
  store.setItem(key, JSON.stringify({ ...result, email, expires: Date.now() + result.expiresInSec * 1000 }))
  return campus
}

export function updateSessionUser(token: string, fields: Partial<Pick<LoginResult['user'], 'point' | 'nickname' | 'campus'>>) {
  const session = readSession()
  if (!session || session.accessToken !== token) return false
  const store = sessionStorage.getItem(key) ? sessionStorage : localStorage
  store.setItem(key, JSON.stringify({ ...session, user: { ...session.user, ...fields } }))
  return true
}
