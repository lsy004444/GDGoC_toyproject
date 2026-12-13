import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { activeEmail, logout, nicknameTaken, readProfile, saveProfile } from './mocks/auth'
import { campuses, type Listing } from './mocks/listings'
import { readAccount, reviewReward, type WrittenReview } from './mocks/reviews'
import './MyPage.css'

function ProfileForm({ email }: { email: string }) {
  const profile = readProfile(email)
  const [name, setName] = useState(profile.nickname)
  const [campus, setCampus] = useState(profile.campus)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const nickname = name.trim()
  const changed = nickname !== profile.nickname
  const issue = !nickname ? '닉네임을 입력해 주세요.'
    : changed && nicknameTaken(nickname) ? '이미 사용 중인 닉네임이에요.' : ''

  function submit(event: FormEvent) {
    event.preventDefault()
    if (issue) return setError(issue)
    if (changed && !checked) return setError('닉네임 중복 확인을 해 주세요.')
    try {
      const message = saveProfile(email, { nickname, campus })
      if (message) return setError(message)
      navigate('/me', { replace: true })
    } catch {
      setError('저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.')
    }
  }

  return <form onSubmit={submit}>
    <div>
      <label htmlFor="nickname">닉네임</label>
      <div className="my-name">
        <input id="nickname" value={name} onChange={e => {
          setName(e.target.value)
          setChecked(false)
          setError('')
        }} />
        <button type="button" onClick={() => { setChecked(!issue); setError(issue) }}>중복 확인</button>
      </div>
      {error ? <small role="alert">{error}</small> : checked && <small role="status">사용 가능한 닉네임이에요.</small>}
    </div>
    <div>주 캠퍼스
      <div className="campus">{campuses.map(c =>
        <button type="button" key={c.id} aria-pressed={campus === c.id}
          onClick={() => setCampus(c.id)}>{c.name}</button>)}</div>
    </div>
    <button className="my-save">저장</button>
  </form>
}

function Activity({ item, review }: { item: Listing; review?: WrittenReview }) {
  const campus = item.campusId === 'sujeong' ? '수정' : '운정그린'
  const average = review && review.scores.reduce((sum, score) => sum + score, 0) / review.scores.length
  return <Link className="my-item" to={'/listings/' + item.id + (review ? '?tab=reviews' : '')}>
    <img className="thumb" src={item.photo} alt="" />
    <span>
      <strong>{average !== undefined ? '★ ' + average.toFixed(1)
        : <>{item.deposit.toLocaleString('ko-KR')} / {item.rent} <small>만원</small></>}</strong>
      <span>{item.title}</span>
      <small>{item.type} ・ {review ? review.text : campus + ' 정문 도보 약 ' + item.minutes + '분'}</small>
      <span className="my-badge">{review ? '+' + reviewReward + 'P' : '거래중'}</span>
    </span>
    <img src="/figma/next.svg" alt="" />
  </Link>
}

const tabs = [
  { id: 'listings', title: '내가 쓴 매물', empty: '아직 등록한 매물이 없어요.' },
  { id: 'reviews', title: '내가 쓴 후기', empty: '아직 작성한 후기가 없어요.' },
  { id: 'favorites', title: '찜 목록', empty: '찜 기능은 준비 중이에요.' },
]

export default function MyPage({ items, editing = false }: { items: Listing[]; editing?: boolean }) {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  useEffect(() => { window.scrollTo(0, 0) }, [editing])
  const email = activeEmail()
  if (!email) return <Navigate to="/login" replace />
  const profile = readProfile(email)
  const account = readAccount()
  const tab = tabs.find(t => t.id === params.get('tab')) ?? tabs[0]
  const mine = items.filter(item => tab.id === 'reviews' ? account.written[item.id]
    : tab.id === 'listings' && item.userData?.owner === email)
  const home = profile.campus === 'sujeong' ? '/' : '/?campus=woonjeong'
  return <main className="my-page">
    <header><Link to={editing ? '/me' : home} aria-label="뒤로"><img src="/figma/back.svg" alt="" /></Link>
      <h1>{editing ? '정보 수정' : '마이페이지'}</h1></header>
    {editing ? <ProfileForm email={email} /> : <>
      <section className="my-profile">
        <img src="/figma/profile.png" alt="" />
        <div><h2>{profile.nickname}</h2><small>{email}</small>
          <small>주 캠퍼스 ・ {profile.campus === 'sujeong' ? '수정' : '운정그린'}</small></div>
        <Link to="/me/edit">정보 수정</Link>
      </section>
      <div className="my-points">보유 포인트 <b>{account.points} <span>P</span></b></div>
      <nav aria-label="나의 활동">{tabs.map(t =>
        <Link key={t.id} to={'?tab=' + t.id} replace aria-current={t === tab ? 'page' : undefined}>{t.title}</Link>)}</nav>
      <section className="my-activity">
        {mine.map(item => <Activity key={item.id} item={item}
          review={tab.id === 'reviews' ? account.written[item.id] : undefined} />)}
        {!mine.length && <p>{tab.empty}</p>}
      </section>
      <button className="my-logout" onClick={() => { logout(); navigate('/login', { replace: true }) }}>로그아웃</button>
    </>}
  </main>
}
