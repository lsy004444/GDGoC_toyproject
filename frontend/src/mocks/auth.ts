import { readSession, remoteAuth } from '../api/session'
import type { Campus } from './listings'

export const codeLifetime = 300_000
export const schoolMail = /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@sungshin\.ac\.kr$/i
export const mailError = 'sungshin.ac.kr 학교 메일 주소를 입력해 주세요.'

export function sendMockCode(previous?: string) {
  const value = previous ? (Number(previous) + 1) % 1000000 : 123456
  return { code: String(value).padStart(6, '0'), expires: Date.now() + codeLifetime }
}

export type Profile = { nickname: string; campus: Campus['id'] }
const profilesKey = 'daebang.mock-profiles'
const sessionKey = 'daebang.mock-session'

function profiles(): Record<string, Profile> {
  return JSON.parse(localStorage.getItem(profilesKey) ?? '{}')
}

export function nicknameTaken(name: string) {
  return name === '김수정' || Object.values(profiles()).some(profile => profile.nickname === name)
}

export function register(email: string, profile: Profile) {
  const accounts = profiles()
  if (accounts[email]) return '이미 가입한 학교 메일이에요.'
  if (nicknameTaken(profile.nickname)) return '이미 사용 중인 닉네임이에요.'
  localStorage.setItem(profilesKey, JSON.stringify({ ...accounts, [email]: profile }))
  login(email, false)
}

// 화면 검증용 세션. 비밀번호는 저장하거나 전송하지 않는다.
export function login(email: string, keep: boolean) {
  localStorage.removeItem(sessionKey)
  sessionStorage.removeItem(sessionKey)
  const storage = keep ? localStorage : sessionStorage
  storage.setItem(sessionKey, email)
  return profiles()[email]?.campus
}

export function activeEmail() {
  if (remoteAuth) return readSession()?.email ?? null
  return sessionStorage.getItem(sessionKey) ?? localStorage.getItem(sessionKey)
}

export function readProfile(email: string): Profile {
  return profiles()[email] ?? { nickname: email.split('@')[0], campus: 'sujeong' }
}

export function saveProfile(email: string, profile: Profile) {
  if (activeEmail() !== email) return '다시 로그인해 주세요.'
  if (profile.nickname !== readProfile(email).nickname && nicknameTaken(profile.nickname)) {
    return '이미 사용 중인 닉네임이에요.'
  }
  localStorage.setItem(profilesKey, JSON.stringify({ ...profiles(), [email]: profile }))
}

export function logout() {
  localStorage.removeItem(sessionKey)
  sessionStorage.removeItem(sessionKey)
}
