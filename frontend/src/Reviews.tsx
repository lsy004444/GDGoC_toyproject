import { useRef, useState } from 'react'
import { criteria, reviews, reviewReward, unlockCost, unlockReviews, type Account } from './mocks/reviews'
import ReviewForm from './ReviewForm'
import './Reviews.css'

type Props = { id: string; account: Account; setAccount: (value: Account) => void }

export default function Reviews({ id, account, setAccount }: Props) {
  const group = reviews[id]
  const mine = account.written[id]
  const [writing, setWriting] = useState(false)
  const [saved, setSaved] = useState(false)
  const count = group?.comments.length ?? 0
  const scores = criteria.map((_, i) => {
    const total = (group?.scores[i] ?? 0) * count + (mine?.scores[i] ?? 0)
    return total / Math.max(1, count + Number(!!mine))
  })
  const [selected, setSelected] = useState([0, 1])
  const [showAll, setShowAll] = useState(false)
  const confirm = useRef<HTMLDialogElement>(null)
  const unlocked = account.unlocked.includes(id)
  const insufficient = account.points < unlockCost
  const match = selected.length
    ? Math.round(selected.reduce((sum, i) => sum + scores[i], 0) * 20 / selected.length)
    : 0

  function approve() {
    setAccount(unlockReviews(id))
    confirm.current?.close()
  }

  return <section className="reviews">
    <div className="review-heading">
      <h2>직접 살아본 수정이의 이야기</h2>
      <output aria-label="보유 포인트">{account.points}P</output>
    </div>
    {mine && <div className="review-card own-review">
      {saved && <p role="status">후기가 등록되어 {reviewReward}P가 적립됐어요.</p>}
      <b>내 후기</b> · <small>{mine.period} 거주</small>
      <p>{mine.text}</p>
      <small>{criteria.map((label, i) => label + ' ' + mine.scores[i]).join(' · ')}</small>
    </div>}
    {!count && !mine ? (
      <div className="review-gate">
        아직 등록된 후기가 없어요
        <button className="review-primary" onClick={() => setWriting(true)}>첫 후기 쓰고 {reviewReward}P 받기</button>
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
        <small>{selected.map(i => criteria[i] + ' ' + scores[i].toFixed(1)).join(' · ')} (별점으로 계산)</small>
      </div>}
      <div className="review-scores">
        {scores.map((score, i) => <div key={i}>{criteria[i]}
          <span aria-hidden="true">{'★'.repeat(Math.round(score))}{'☆'.repeat(5 - Math.round(score))}</span>
          {score.toFixed(1)}
        </div>)}
      </div>
      {group && (unlocked ? <>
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
      </> : <div className="review-gate">
        <img src="/figma/review-lock.svg" alt="" />
        {mine ? '다른 실거주 후기가 잠겨있어요' : '실거주 후기가 잠겨있어요'}
        {group.noiseWarnings > 0 && <small>⚠ 방음 주의 후기 {group.noiseWarnings}건이 있어요</small>}
        {insufficient && <p role="alert">포인트가 부족해요. 열람하려면 {unlockCost - account.points}P가 더 필요해요.</p>}
        <button className="review-primary" disabled={insufficient}
          onClick={() => confirm.current?.showModal()}>{unlockCost}P로 후기 보기</button>
        <dialog className="review-confirm" ref={confirm} aria-label="후기 열람">
          <div className="review-heading">
            <h2>후기 열람</h2>
            <button aria-label="닫기" onClick={() => confirm.current?.close()}><img src="/figma/close.svg" alt="" /></button>
          </div>
          <div className="lock-circle"><img src="/figma/review-lock.svg" alt="" /></div>
          <h2>{unlockCost}P를 사용해 후기를 열람할까요?</h2>
          <div className="review-balance">보유 포인트 <b>{account.points}P</b></div>
          <p>이 매물의 모든 실거주 후기를 볼 수 있어요.</p>
          <div className="review-actions">
            <button onClick={() => confirm.current?.close()}>취소</button>
            <button className="review-primary" onClick={approve}>열람하기</button>
          </div>
        </dialog>
      </div>)}
    </>}
    {!mine && <button className="review-write" onClick={() => setWriting(true)}>후기 작성</button>}
    {writing && <ReviewForm id={id} onClose={() => setWriting(false)} onSaved={updated => {
      setAccount(updated)
      setWriting(false)
      setSaved(true)
      requestAnimationFrame(() => document.querySelector('.review-heading')?.scrollIntoView({ block: 'center' }))
    }} />}
  </section>
}
