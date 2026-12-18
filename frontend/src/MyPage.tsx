import { remoteAuth } from './api/session'
import { useNickname } from './useNickname'
import { NicknameField } from './NicknameField'
import { useAccount } from './accountStore'
import { Heading, CampusPicker } from './Shared'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { type Profile } from './mocks/auth'
import { type Listing } from './mocks/listings'
import { reviewReward, type WrittenReview } from './mocks/reviews'
import './MyPage.css'

function ProfileForm({ email, profile }: { email: string; profile: Profile }) {
  const saveProfile = useAccount(state => state.saveProfile)
  const nickname = useNickname(profile.nickname)
  const [campus, setCampus] = useState(profile.campus)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  function submit(event: FormEvent) {
    event.preventDefault()
    if (nickname.error) return setError(nickname.error)
    try {
      const message = saveProfile(email, { nickname: nickname.name, campus })
      if (message) return setError(message)
      navigate('/me', { replace: true })
    } catch {
      setError('저장할 수 없어요. 브라우저 저장 공간을 확인해 주세요.')
    }
  }

  return <form onSubmit={submit}>
    <NicknameField field={nickname} rowClass="my-name" clearError={() => setError("")} />
    {error && <small role="alert">{error}</small>}
    <div>주 캠퍼스
      <CampusPicker value={campus} select={c => setCampus(c.id)} />
    </div>
    <button className="my-save">저장</button>
  </form>
}

function Activity({ item, review }: { item: Listing; review?: WrittenReview }) {
  const campus = item.campusId === 'sujeong' ? '수정' : '운정그린'
  const average = review && review.scores.reduce((sum, score) => sum + score, 0) / review.scores.length
  return <Link className="my-item" data-completed={!review && item.status === "COMPLETED"} to={'/listings/' + item.id + (review ? '?tab=reviews' : '')}>
    <img className="thumb" src={item.photo} alt="" />
    <span>
      <strong>{average !== undefined ? '★ ' + average.toFixed(1)
        : <>{item.deposit.toLocaleString('ko-KR')} / {item.rent} <small>만원</small></>}</strong>
      <span>{item.title}</span>
      <small>{item.type} ・ {review ? review.text : campus + ' 정문 도보 약 ' + item.minutes + '분'}</small>
      <span className="my-badge">{review ? '+' + reviewReward + 'P' : item.status === 'COMPLETED' ? '거래 완료' : '거래중'}</span>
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
  const { email, profile, account, logout } = useAccount()
  if (remoteAuth && editing) return <Navigate to="/me" replace />
  if (!email || !profile) return <Navigate to="/login" replace />
  const tab = tabs.find(t => t.id === params.get('tab')) ?? tabs[0]
  const mine = items.filter(item => tab.id === 'reviews' ? account.written[item.id]
    : tab.id === 'listings' && item.userData?.owner === email)
  const home = profile.campus === 'sujeong' ? '/' : '/?campus=woonjeong'
  return <main className="my-page">
    <Heading title={editing ? "정보 수정" : "마이페이지"} back={editing ? "/me" : home} />
    {editing ? <ProfileForm key={email} email={email} profile={profile} /> : <>
      <section className="my-profile">
        <img src="/figma/profile.png" alt="" />
        <div><h2>{profile.nickname}</h2><small>{email}</small>
          <small>주 캠퍼스 ・ {profile.campus === 'sujeong' ? '수정' : '운정그린'}</small></div>
        {!remoteAuth && <Link to="/me/edit">정보 수정</Link>}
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
