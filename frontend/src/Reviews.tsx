import { Link } from 'react-router-dom'
import { syncUser } from './accountStore'
import { authError } from './api/auth'
import { remoteListings } from './api/listings'
import { readSession } from './api/session'
import { createReview, getReviews, scoreValues, unlock, type ReviewInput, type ReviewList } from './api/reviews'
import { useEffect, useRef, useState } from 'react'
import { criteria, reviews, reviewReward, submitReview, unlockCost, unlockReviews, type Account } from './mocks/reviews'
import ReviewForm from './ReviewForm'
import './Reviews.css'

type Props = { onCount: (count: number) => void; own: boolean; id: string; account: Account; setAccount: (value: Account) => void }

export default function Reviews({ onCount, id, own, account, setAccount }: Props) {
  const [list, setList] = useState<ReviewList>()
  const [revision, setRevision] = useState(0)
  const [loadError, setLoadError] = useState('')
  const [unlockError, setUnlockError] = useState('')
  const [unlocking, setUnlocking] = useState(false)
  const [notice, setNotice] = useState('')
  const token = remoteListings ? readSession()?.accessToken : undefined
  const canWrite = !remoteListings || !!token
  const [writing, setWriting] = useState(false)
  const [selected, setSelected] = useState([0, 1])
  const [showAll, setShowAll] = useState(false)
  const confirm = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (!remoteListings) return
    const controller = new AbortController()
    getReviews(id, controller.signal).then(data => {
      if (controller.signal.aborted) return
      setList(data)
      onCount(data.reviewCount)
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(authError(error))
    })
    return () => controller.abort()
  }, [id, revision, onCount])

  function reload() {
    setList(undefined)
    setLoadError('')
    setRevision(value => value + 1)
  }

  if (remoteListings && !list) return <section className="reviews">
    {notice && <p role="status">{notice}</p>}
    {loadError ? <><p role="alert">{loadError}</p><button onClick={reload}>다시 시도</button></>
        : <div className="reviews-loading" role="status">
          <progress aria-label="후기 로딩" />
          실거주 후기를 불러오는 중이에요.
        </div>}
  </section>

  const group = list ? undefined : reviews[id]
  const mine = list ? !list.locked && list.reviews.some(row => row.isMine) : account.written[id]
  const count = list?.reviewCount ?? group?.comments.length ?? 0
  const scores = list ? scoreValues(list.averages) : criteria.map((_, i) => {
    const total = (group?.scores[i] ?? 0) * count + (account.written[id]?.scores[i] ?? 0)
    return total / Math.max(1, count + Number(!!mine))
  })
  const unlocked = list ? !list.locked : own || !!mine || account.unlocked.includes(id)
  const cost = list?.unlockCost ?? unlockCost
  const insufficient = canWrite && account.points < cost
  const match = selected.length
    ? Math.round(selected.reduce((sum, i) => sum + scores[i], 0) * 20 / selected.length)
    : 0

  async function approve() {
    if (!count || unlocked || unlocking || !canWrite) return
    if (remoteListings) {
      if (!token) return
      setUnlocking(true)
      setUnlockError('')
      try {
        const result = await unlock(id)
        syncUser(token, { point: result.point })
        setNotice(result.usedPoint + 'P 사용 · 잔액 ' + result.point + 'P')
        reload()
      } catch (error) {
        setUnlockError(authError(error))
      } finally {
        setUnlocking(false)
      }
    } else {
      setAccount(unlockReviews(id))
    }
    confirm.current?.close()
  }

  async function save(input: ReviewInput) {
    if (remoteListings) {
      if (!token) throw new Error('로그인이 필요해요.')
      try {
        const result = await createReview(id, input)
        syncUser(token, { point: result.point })
        setNotice('후기가 등록되어 ' + result.earnedPoint + 'P가 적립됐어요. 잔액 ' + result.point + 'P')
        reload()
      } catch (error) {
        throw new Error(authError(error))
      }
    } else {
      setAccount(submitReview(id, { scores: input.scores, text: input.text, period: input.start + '~' + input.end }))
      setNotice('후기가 등록되어 ' + reviewReward + 'P가 적립됐어요.')
    }
    setWriting(false)
    requestAnimationFrame(() => document.querySelector('.review-heading')?.scrollIntoView({ block: 'center' }))
  }

  return <section className="reviews">
    <div className="review-heading">
      <h2>직접 살아본 수정이의 이야기</h2>
    </div>
    {notice && <p role="status">{notice}</p>}
    {typeof mine === "object" && <div className="review-card own-review">
      <b>내 후기</b> · <small>{mine.period} 거주</small>
      <p>{mine.text}</p>
      <small>{criteria.map((label, i) => label + ' ' + mine.scores[i]).join(' · ')}</small>
    </div>}
    {!count && !mine ? (
      <div className="review-gate">
        아직 등록된 후기가 없어요
        {canWrite && <button className="review-primary" onClick={() => setWriting(true)}>첫 후기 쓰고 {reviewReward}P 받기</button>}
      </div>
    ) : <>
      나한테 중요한 기준 (여러 개 선택)
      <div className="review-options">
        {criteria.map((label, i) => {
          const active = selected.includes(i)
          return <button key={label} aria-pressed={active}
            onClick={() => setSelected(active ? selected.filter(n => n !== i) : [...selected, i])}>
            {active && '✓ '}{label}
          </button>
        })}
      </div>
      {selected.length > 0 && <div className="review-match">
        <strong>{match}%</strong>내 기준 적합도
        <progress value={match} max={100} />
        <small>{selected.map(i => {
          const average = scores[i]
          // 별점은 1~5점이며 누락값을 대신하는 0에는 기호를 붙이지 않는다.
          const mark = average === 0 ? '' : average >= 4 ? ' ✓' : ' △'
          return criteria[i] + ' ' + average.toFixed(1) + mark
        }).join(' · ')} (별점으로 계산)</small>
      </div>}
      <div className="review-scores">
        {scores.map((score, i) => <div key={i}>{criteria[i]}
          <span aria-hidden="true">{'★'.repeat(Math.round(score))}{'☆'.repeat(5 - Math.round(score))}</span>
          {score.toFixed(1)}
        </div>)}
      </div>
      {list?.aiSummary && unlocked && list.aiSummary.byCriteria.length > 0 && <div className="review-summary">
        <h3>✧ AI 후기 요약</h3>
        {list.aiSummary.byCriteria.map((row, i) => (!selected.length || selected.includes(i)) &&
            <p key={row.criterion}><b>{criteria[i]}</b> {row.status === 'GOOD' ? '✓' : row.status === 'CAUTION' ? '⚠' : '·'} {row.summary}</p>)}
        {list.aiSummary.etc && <p><b>그 외</b> · {list.aiSummary.etc}</p>}
      </div>}
      {list && unlocked && list.reviews.map(row =>
        <div key={row.reviewId} className="review-card">
          <b>{row.isMine ? '내 후기' : row.nickname}</b>
          {row.periodStart && row.periodEnd && <small> · {row.periodStart}~{row.periodEnd} 거주</small>}
          <p>{row.comment}</p>
          <small>{scoreValues(row.scores).map((score, i) => criteria[i] + ' ' + score).join(' · ')}</small>
        </div>)}
      {group && unlocked && <>
        <div className="review-summary">
          <h3>후기 요약</h3>
          {criteria.map((label, i) => (!selected.length || selected.includes(i)) &&
            <p key={label}><b>{label}</b> · {group.summary[i]}</p>)}
        </div>
        <h3>{mine ? '다른 실거주 후기' : '실거주 후기'} {group.comments.length}</h3>
        {group.comments.slice(0, showAll ? undefined : 2).map(comment =>
          <div className="review-card" key={comment.period}>
            <small>익명 수정이 · {comment.period} 거주 · ★ {comment.rating.toFixed(1)}</small>
            <p>{comment.text}</p>
          </div>)}
        {group.comments.length > 2 && <button className="review-more" onClick={() => setShowAll(!showAll)}>
          {showAll ? '접기 ∧' : '후기 ' + (group.comments.length - 2) + '개 더 보기 ∨'}
        </button>}
      </>}
      {!unlocked && count > 0 && <div className="review-gate">
        <img src="/figma/review-lock.svg" alt="" />
        {mine ? '다른 실거주 후기가 잠겨있어요' : '실거주 후기가 잠겨있어요'}
        {list?.teaser && <small>{list.teaser}</small>}
        {unlockError && <p role="alert">{unlockError}</p>}
        {group && group.noiseWarnings > 0 && <small>⚠ 방음 주의 후기 {group.noiseWarnings}건이 있어요</small>}
        {insufficient && <p role="alert">포인트가 부족해요. 열람하려면 {cost - account.points}P가 더 필요해요.</p>}
        <button className="review-primary" disabled={insufficient || unlocking || !canWrite}
          onClick={() => confirm.current?.showModal()}>{cost}P로 후기 보기</button>
        <dialog className="review-confirm" ref={confirm} aria-label="후기 열람">
          <div className="review-heading">
            <h2>후기 열람</h2>
            <button aria-label="닫기" onClick={() => confirm.current?.close()}><img src="/figma/close.svg" alt="" /></button>
          </div>
          <div className="lock-circle"><img src="/figma/review-lock.svg" alt="" /></div>
          <h2>{cost}P를 사용해 후기를 열람할까요?</h2>
          <div className="review-balance">보유 포인트 <b>{account.points}P</b></div>
          <p>이 매물의 모든 실거주 후기를 볼 수 있어요.</p>
          <div className="review-actions">
            <button onClick={() => confirm.current?.close()}>취소</button>
            <button className="review-primary" disabled={unlocking} onClick={approve}>열람하기</button>
          </div>
        </dialog>
      </div>}
    </>}
    {!canWrite ? <Link className="primary" to="/login">로그인하고 후기 이용하기</Link>
      : !mine && <button className="review-write" onClick={() => setWriting(true)}>후기 작성</button>}
    {writing && <ReviewForm onClose={() => setWriting(false)} onSave={save} />}
  </section>
}
