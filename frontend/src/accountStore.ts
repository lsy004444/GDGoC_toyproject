import { campusId, clearSession, updateSessionUser, readSession, remoteAuth, saveSession, type LoginResult } from './api/session'
import { create } from 'zustand'
import * as auth from './mocks/auth'
import { readAccount, type Account } from './mocks/reviews'

// 기존 저장 키와 세션 유지 방식을 그대로 읽는다. Zustand 전용 복사본은 저장하지 않는다.
function snapshot() {
  const session = readSession()
  if (session) {
    const { nickname, campus, point } = session.user
    return { email: session.email, profile: { nickname, campus: campusId(campus) }, account: { written: {}, unlocked: [], points: point } as Account }
  }
  const email = auth.activeEmail()
  return { email, profile: email ? auth.readProfile(email) : null, account: readAccount() }
}

type AccountState = ReturnType<typeof snapshot> & {
  signIn: (email: string, result: LoginResult, keep: boolean) => auth.Profile["campus"]
  login: typeof auth.login
  register: typeof auth.register
  saveProfile: typeof auth.saveProfile
  logout: typeof auth.logout
  setAccount: (account: Account) => void
}

export const useAccount = create<AccountState>(set => ({
  ...snapshot(),
  signIn(email, result, keep) {
    const campus = saveSession(email, result, keep)
    set(snapshot())
    return campus
  },
  login(email, keep) {
    const campus = auth.login(email, keep)
    set(snapshot())
    return campus
  },
  register(email, profile) {
    const error = auth.register(email, profile)
    if (!error) set(snapshot())
    return error
  },
  saveProfile(email, profile) {
    const error = auth.saveProfile(email, profile)
    if (!error) set(snapshot())
    return error
  },
  logout() {
    if (remoteAuth) clearSession()
    else auth.logout()
    set(snapshot())
  },
  setAccount: account => set({ account }),
}))

export function refreshAccount() {
  useAccount.setState(snapshot())
}

export function syncUser(token: string, fields: Parameters<typeof updateSessionUser>[1]) {
  if (updateSessionUser(token, fields)) refreshAccount()
}
