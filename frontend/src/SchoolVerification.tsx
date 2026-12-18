import { useEffect, useState } from 'react'
import { authError, sendEmail, verifyEmail } from './api/auth'
import { remoteAuth } from './api/session'
import { mailError, schoolMail, sendMockCode } from './mocks/auth'

type Challenge = { expires: number; resend: number; code?: string }

export default function SchoolVerification({ onVerified }: { onVerified: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const address = email.trim().toLowerCase()
  const key = 'daebang.challenge.' + (remoteAuth ? 'api.' : 'mock.') + address
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const [busy, setBusy] = useState(false)
  const [now, setNow] = useState(Date.now)
  const challenge: Challenge | null = JSON.parse(sessionStorage.getItem(key) ?? 'null')
  const seconds = (until = 0) => Math.max(0, Math.ceil((until - now) / 1000))
  const remaining = seconds(challenge?.expires)
  const cooldown = seconds(challenge?.resend)
  const running = !verified && (remaining > 0 || cooldown > 0)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [running])

  async function send() {
    if (busy || verified || Date.now() < (challenge?.resend ?? 0)) return
    if (!schoolMail.test(address)) return setError(mailError)
    setBusy(true)
    setError('')
    try {
      let next: Challenge
      if (remoteAuth) {
        const result = await sendEmail(address)
        next = { expires: Date.now() + result.expiresInSec * 1000, resend: Date.now() + result.resendAfterSec * 1000 }
      } else {
        next = { ...sendMockCode(challenge?.code), resend: Date.now() + 60000 }
      }
      sessionStorage.setItem(key, JSON.stringify(next))
      setCode('')
      setNow(Date.now())
    } catch (e) { setError(authError(e)) }
    finally { setBusy(false) }
  }

  async function verify() {
    if (busy || verified) return
    if (!challenge) return setError('인증코드를 먼저 발송해 주세요.')
    if (Date.now() >= challenge.expires) { setError(''); setNow(Date.now()); return }
    if (code.length !== 6) return setError('인증코드 6자리를 입력해주세요.')
    setBusy(true)
    try {
      const valid = remoteAuth ? (await verifyEmail(address, code)).verified : challenge.code === code
      if (!valid) return setError('인증코드가 일치하지 않아요.')
      setVerified(true)
      setError('')
      onVerified(address)
    } catch (e) { setError(authError(e)) }
    finally { setBusy(false) }
  }

  return <>
    <div>
      <label htmlFor="school-email">학교 메일</label>
      <div className="auth-row">
        <input id="school-email" type="email" disabled={busy} value={email} placeholder="아이디@sungshin.ac.kr"
          onChange={e => {
            setEmail(e.target.value)
            setCode('')
            setNow(Date.now())
            setError('')
            setVerified(false)
            onVerified('')
          }} />
        <button type="button" disabled={busy || verified || cooldown > 0} onClick={send}>
          {verified ? '인증 완료' : challenge ? '재발송' : '인증코드 발송'}
        </button>
      </div>
      {!verified && cooldown > 0 && <small>{cooldown}초 후 재발송할 수 있어요.</small>}
    </div>
    <div className="auth-code">
      {running && <span role="timer">남은 시간 {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>}
      <label htmlFor="code">인증코드</label>
      <div className="auth-row">
        <input id="code" inputMode="numeric" maxLength={6} value={code} placeholder="6자리 숫자 입력"
          disabled={busy || verified} autoComplete="one-time-code"
          onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError('') }} />
        <button type="button" disabled={busy || verified} onClick={verify}>확인</button>
      </div>
      {verified ? <small role="status">학교 메일 인증이 완료됐어요.</small>
        : challenge && !remaining ? <small role="alert">인증코드가 만료됐어요. 재발송해 주세요.</small>
        : challenge?.code && <small className="mock-code">테스트 코드 {challenge.code} · 실제 메일은 발송되지 않아요.</small>}
      {error && (!challenge || remaining > 0) && <small role="alert">{error}</small>}
    </div>
  </>
}
