import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { login, mailError, nicknameTaken, register, schoolMail, sendMockCode } from './mocks/auth'
import { campuses, type Campus } from './mocks/listings'
import './AuthScreens.css'

function Heading({ title, back }: { title: string; back: string }) {
  useEffect(() => { window.scrollTo(0, 0) }, [])
  return <header><Link to={back} aria-label="뒤로"><img src="/figma/back.svg" alt="" /></Link>
    <h1>{title}</h1></header>
}

function home(campus?: Campus['id']) {
  return campus === 'woonjeong' ? '/?campus=woonjeong' : '/'
}

export function Login() {
  const navigate = useNavigate()
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim().toLowerCase()
    if (!schoolMail.test(email)) return setError(mailError)
    if (!data.get('password')) return setError('비밀번호를 입력해 주세요.')
    navigate(home(login(email, data.has('keep'))))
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
      <button className="primary">로그인</button>
      <Link to="/signup">아직 계정이 없나요? 회원가입</Link>
      <small>화면 확인용 로그인이에요.<br />실제 메일 인증은 진행되지 않아요.</small>
    </form>
  </main>
}

function SchoolVerification({ onVerified }: { onVerified: (email: string) => void }) {
  const [email, setEmail] = useState('')
  const [challenge, setChallenge] = useState<ReturnType<typeof sendMockCode>>()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [verified, setVerified] = useState(false)
  const [now, setNow] = useState(Date.now)
  const remaining = challenge ? Math.max(0, Math.ceil((challenge.expires - now) / 1000)) : 0
  const running = !!challenge && !verified && remaining > 0
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [running])

  function send() {
    if (!schoolMail.test(email.trim())) return setError(mailError)
    setChallenge(sendMockCode(challenge?.code))
    setCode('')
    setError('')
    setNow(Date.now())
  }

  function verify() {
    if (!challenge) return setError('인증코드를 먼저 발송해 주세요.')
    if (Date.now() >= challenge.expires) return setNow(Date.now())
    if (code !== challenge.code) return setError('인증코드가 일치하지 않아요.')
    setVerified(true)
    setError('')
    onVerified(email.trim().toLowerCase())
  }

  return <>
    <div>
      <label htmlFor="school-email">학교 메일</label>
      <div className="auth-row">
        <input id="school-email" type="email" value={email} placeholder="아이디@sungshin.ac.kr"
          onChange={e => {
            setEmail(e.target.value)
            setChallenge(undefined)
            setCode('')
            setError('')
            setVerified(false)
            onVerified('')
          }} />
        <button type="button" disabled={verified} onClick={send}>
          {verified ? '인증 완료' : challenge ? '재발송' : '인증코드 발송'}
        </button>
      </div>
      {!challenge && error && <small role="alert">{error}</small>}
    </div>
    <div className="auth-code">
      {running && <span role="timer">남은 시간 {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>}
      <label htmlFor="code">인증코드</label>
      <div className="auth-row">
        <input id="code" inputMode="numeric" maxLength={6} value={code} placeholder="6자리 숫자 입력"
          disabled={verified} autoComplete="one-time-code"
          onChange={e => { setCode(e.target.value.replace(/\D/g, '')); setError('') }} />
        <button type="button" disabled={verified} onClick={verify}>확인</button>
      </div>
      {verified ? <small role="status">학교 메일 인증이 완료됐어요.</small>
        : challenge && !remaining ? <small role="alert">인증코드가 만료됐어요. 재발송해 주세요.</small>
        : challenge && <>
          <small className="mock-code">테스트 코드 {challenge.code} · 실제 메일은 발송되지 않아요.</small>
          {error && <small role="alert">{error}</small>}
        </>}
    </div>
  </>
}

export function Signup() {
  const navigate = useNavigate()
  const [verifiedEmail, setVerifiedEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [checked, setChecked] = useState(false)
  const [campus, setCampus] = useState<Campus['id']>('sujeong')
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [error, setError] = useState('')
  const name = nickname.trim()
  const nicknameError = !name ? '닉네임을 입력해 주세요.' : nicknameTaken(name) ? '이미 사용 중인 닉네임이에요.' : ''

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (!verifiedEmail) return setError('학교 메일 인증을 완료해 주세요.')
    if (nicknameError) return setError(nicknameError)
    if (!checked) return setError('닉네임 중복 확인을 해 주세요.')
    if (String(data.get('password')).length < 8) return setError('비밀번호를 8자 이상 입력해 주세요.')
    if (data.get('password') !== data.get('repeat')) return setError('비밀번호가 일치하지 않아요.')
    if (!terms || !privacy) return setError('필수 약관에 동의해 주세요.')
    const issue = register(verifiedEmail, { nickname: name, campus })
    if (issue) return setError(issue)
    navigate('/signup/complete', { replace: true, state: { campus } })
  }

  return <main className="auth">
    <Heading title="회원가입" back="/login" />
    <form className="signup-form" onSubmit={submit} noValidate onChange={() => setError('')}>
      <div><h2>수정이라면, 안심하고</h2><p>학교 메일로 우리 학교 학생임을 확인해요.</p></div>
      <SchoolVerification onVerified={value => { setVerifiedEmail(value); setError('') }} />
      <div>
        <label htmlFor="nickname">닉네임</label>
        <div className="auth-row">
          <input id="nickname" value={nickname} onChange={e => { setNickname(e.target.value); setChecked(false) }} />
          <button type="button" onClick={() => { setChecked(true); setError('') }}>중복 확인</button>
        </div>
        {checked && <small role={nicknameError ? 'alert' : 'status'}>{nicknameError || '사용 가능한 닉네임이에요.'}</small>}
      </div>
      <label>비밀번호<input type="password" name="password" autoComplete="new-password" placeholder="8자 이상 입력" /></label>
      <label>비밀번호 확인<input type="password" name="repeat" autoComplete="new-password" /></label>
      <div>주 캠퍼스
        <div className="campus">{campuses.map(c => <button type="button" key={c.id}
          aria-pressed={campus === c.id} onClick={() => setCampus(c.id)}>{c.name}</button>)}</div>
      </div>
      <label className="check all"><input type="checkbox" checked={terms && privacy}
        onChange={e => { setTerms(e.target.checked); setPrivacy(e.target.checked) }} />전체 동의</label>
      <div><label className="check"><input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} />서비스 이용약관 (필수)</label>
        <p>플랫폼은 정보 공유만 제공하며, 거래·계약은 당사자 간에 이뤄져요</p></div>
      <label className="check"><input type="checkbox" checked={privacy} onChange={e => setPrivacy(e.target.checked)} />개인정보 수집 및 이용 (필수)</label>
      {error && <small role="alert">{error}</small>}
      <button className="primary">가입하기</button>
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
      <p>대방어에서 나에게 맞는 방을 찾아보세요.<br />가입 보너스 100포인트를 드렸어요.</p>
      <div className="bonus">가입 보너스 +100P</div>
      <Link className="primary" to={home(state.campus)} replace>시작하기</Link>
    </div>
  </main>
}
