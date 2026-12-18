import { useNickname } from './useNickname'
import { NicknameField } from './NicknameField'
import { useAccount } from './accountStore'
import { Heading, CampusPicker } from './Shared'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import SchoolVerification from './SchoolVerification'
import * as service from './api/auth'
import { remoteAuth, campusCode } from './api/session'
import { mailError, schoolMail } from './mocks/auth'
import { type Campus } from './mocks/listings'
import './AuthScreens.css'

function home(campus?: Campus['id']) {
  return campus === 'woonjeong' ? '/?campus=woonjeong' : '/'
}

export function Login() {
  const { login, signIn } = useAccount()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    if (!schoolMail.test(email)) return setError(mailError)
    if (!data.get('password')) return setError('비밀번호를 입력해 주세요.')
    setBusy(true)
    try {
      const keep = data.has('keep')
      const campus = remoteAuth ? signIn(email, await service.login(email, String(data.get('password'))), keep) : login(email, keep)
      navigate(home(campus))
    } catch (e) { setError(service.authError(e)) }
    finally { setBusy(false) }
  }
  return <main className="auth">
    <Heading title="로그인" back="/" />
    <form className="login-form" onSubmit={submit} noValidate>
      <div className="welcome">
        <img width="102" height="80" src="/figma/auth-logo.png" alt="" />
        <h2>반가워요, 대방어예요</h2>
        <p>대학생 방 어떻게 구해?<br />수정이들끼리 나누는 솔직한 자취 이야기</p>
      </div>
      <label>학교 메일<input name="email" type="email" placeholder="메일주소@sungshin.ac.kr" /></label>
      <label>비밀번호<input name="password" type="password" placeholder="비밀번호를 입력해주세요" /></label>
      <label className="check"><input type="checkbox" name="keep" />로그인 유지</label>
      {error && <small role="alert">{error}</small>}
      <button className="primary" disabled={busy}>로그인</button>
      <Link to="/signup">아직 계정이 없나요? 회원가입</Link>
      {!remoteAuth && <small>화면 확인용 로그인이에요.<br />실제 메일 인증은 진행되지 않아요.</small>}
    </form>
  </main>
}

export function Signup() {
  const register = useAccount(state => state.register)
  const navigate = useNavigate()
  const [attempt, setAttempt] = useState(0)
  const [verifiedAt, setVerifiedAt] = useState(0)
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const nickname = useNickname()
  const [campus, setCampus] = useState<Campus['id']>('sujeong')
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [error, setError] = useState('')

  const [busy, setBusy] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    if (!verifiedEmail) return setError('학교 메일 인증을 완료해 주세요.')
    if (Date.now() - verifiedAt >= 1800000) {
      setVerifiedEmail('')
      setAttempt(value => value + 1)
      return setError('인증 후 30분이 지났어요. 메일을 다시 인증해주세요.')
    }
    if (nickname.error) return setError(nickname.error)
    const password = String(data.get('password'))
    if (password.length < 8 || !/[a-z]/i.test(password) || !/[0-9]/.test(password)) return setError('비밀번호는 영문과 숫자를 포함해 8자 이상이에요.')
    if (data.get('password') !== data.get('repeat')) return setError('비밀번호가 일치하지 않아요.')
    if (!terms || !privacy) return setError('필수 약관에 동의해 주세요.')
    if (remoteAuth) {
      setBusy(true)
      try {
        const { point } = await service.signup({ email: verifiedEmail, nickname: nickname.name, password,
          campus: campusCode[campus], agreeTerms: terms, agreePrivacy: privacy })
        navigate('/signup/complete', { replace: true, state: { campus, point } })
      } catch (e) { setError(service.authError(e)) }
      finally { setBusy(false) }
      return
    }
    const issue = register(verifiedEmail, { nickname: nickname.name, campus })
    if (issue) return setError(issue)
    navigate('/signup/complete', { replace: true, state: { campus } })
  }

  return <main className="auth">
    <Heading title="회원가입" back="/login" />
    <form className="signup-form" onSubmit={submit} noValidate onChange={() => setError('')}>
      <div><h2>수정이라면, 안심하고</h2><p>학교 메일로 우리 학교 학생임을 확인해요.</p></div>
      <SchoolVerification key={attempt} onVerified={value => { setVerifiedAt(Date.now()); setVerifiedEmail(value); setError('') }} />
      <NicknameField field={nickname} rowClass="auth-row" clearError={() => setError("")} />
      <label>비밀번호<input type="password" name="password" autoComplete="new-password" placeholder="영문·숫자 포함 8자 이상" /></label>
      <label>비밀번호 확인<input type="password" name="repeat" autoComplete="new-password" /></label>
      <div>주 캠퍼스
        <CampusPicker value={campus} select={c => setCampus(c.id)} />
      </div>
      <label className="check all"><input type="checkbox" checked={terms && privacy}
        onChange={e => { setTerms(e.target.checked); setPrivacy(e.target.checked) }} />전체 동의</label>
      <div><label className="check"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />서비스 이용약관 (필수)</label>
        <p>플랫폼은 정보 공유만 제공하며, 거래·계약은 당사자 간에 이뤄져요</p></div>
      <label className="check"><input type="checkbox" checked={privacy} onChange={e => setPrivacy(e.target.checked)} />개인정보 수집 및 이용 (필수)</label>
      {error && <small role="alert">{error}</small>}
      <button className="primary" disabled={busy}>가입하기</button>
    </form>
  </main>
}

export function SignupComplete() {
  const { state } = useLocation()
  if (!state?.campus) return <Navigate to="/signup" replace />
  return <main className="auth">
    <Heading title="가입 완료" back="/login" />
    <div className="welcome complete">
      <div className="success-icon"><img src="/figma/auth-check.svg" alt="" /></div>
      <h2>가입을 환영해요!</h2>
      <p>대방어에서 나에게 맞는 방을 찾아보세요.<br />가입 보너스 {state.point ?? 100}포인트를 드렸어요.</p>
      <div className="bonus">가입 보너스 +{state.point ?? 100}P</div>
      <Link className="primary" to={remoteAuth ? "/login" : home(state.campus)} replace>{remoteAuth ? "로그인" : "시작하기"}</Link>
    </div>
  </main>
}
