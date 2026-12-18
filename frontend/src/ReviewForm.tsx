import { DialogHeading } from './Shared'
import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { criteria, reviewReward } from './mocks/reviews'
import type { ReviewInput } from './api/reviews'

type Props = { onClose: () => void; onSave: (input: ReviewInput) => Promise<void> }

type MonthProps = {
  label: string
  value: string
  invalid: boolean
  onChange: (value: string) => void
}

function MonthPicker({ label, value, invalid, onChange }: MonthProps) {
  const picker = useRef<HTMLDialogElement>(null)
  const [currentYear] = useState(() => new Date().getFullYear())
  const [year, setYear] = useState(currentYear)
  const [savedYear, savedMonth] = value.split('.').map(Number)

  function open() {
    setYear(savedYear || currentYear)
    picker.current?.showModal()
    requestAnimationFrame(() => {
      picker.current?.querySelector('.year-list [aria-pressed=true]')?.scrollIntoView({ block: 'center' })
    })
  }

  return <>
    <button className="month-field" type="button" aria-haspopup="dialog"
      aria-label={label + (value ? ' ' + savedYear + '년 ' + savedMonth + '월' : ' 선택')}
      aria-invalid={invalid} onClick={open}>
      {value ? savedYear + '년 ' + savedMonth + '월' : label + ' 선택'}
    </button>
    <dialog ref={picker} className="month-picker" aria-label={label + ' 선택'}>
      <div className="review-heading">
        <h2>{label} 선택</h2>
        <button type="button" aria-label="선택 취소" onClick={() => picker.current?.close()}>
          <img src="/figma/write-close.svg" alt="" />
        </button>
      </div>
      <div className="month-options">
        <div className="year-list" role="group" aria-label="연도">
          {Array.from({ length: 101 }, (_, i) => currentYear + 1 - i).map(y =>
            <button key={y} type="button" aria-pressed={year === y} onClick={() => setYear(y)}>{y}년</button>)}
        </div>
        <div className="month-list" role="group" aria-label={year + '년 월 선택'}>
          {Array.from({ length: 12 }, (_, i) => i + 1).map(m =>
            <button key={m} type="button" aria-pressed={year === savedYear && m === savedMonth}
              onClick={() => {
                onChange(year + '.' + String(m).padStart(2, '0'))
                picker.current?.close()
              }}>{m}월</button>)}
        </div>
      </div>
    </dialog>
  </>
}

export default function ReviewForm({ onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const submitted = useRef(false)
  const [scores, setScores] = useState(criteria.map(() => 0))
  const [text, setText] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [validate, setValidate] = useState(false)
  const [failed, setFailed] = useState('')
  const [saving, setSaving] = useState(false)
  const invalidStart = !start
  const invalidEnd = !end
  const reversed = !invalidStart && !invalidEnd && start > end

  useLayoutEffect(() => { dialog.current?.showModal() }, [])

  async function save(event: FormEvent) {
    event.preventDefault()
    if (submitted.current) return
    if (scores.includes(0) || !text.trim() || invalidStart || invalidEnd || reversed) {
      setValidate(true)
      requestAnimationFrame(() => dialog.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: 'nearest' }))
      return
    }
    submitted.current = true
    setSaving(true)
    setFailed('')
    try {
      await onSave({ scores, text: text.trim(), start, end })
    } catch (error) {
      submitted.current = false
      setSaving(false)
      setFailed(error instanceof Error ? error.message : '저장하지 못했어요. 다시 시도해주세요.')
    }
  }

  return <dialog ref={dialog} aria-label="실거주 후기 작성" className="write-dialog" onCancel={event => saving ? event.preventDefault() : onClose()}>
    <form onSubmit={save}>
      <DialogHeading className="review-heading" title="실거주 후기 작성" icon="write-close" onClose={() => { if (!saving) onClose() }} />
      <p>등록하면 {reviewReward}포인트가 적립돼요.</p>
      {criteria.map((label, i) => <div key={label}>
        <div role="group" aria-label={label} className="rating-row">
          <span>{label}</span>
          {[1, 2, 3, 4, 5].map(score =>
            <button type="button" key={score} aria-label={label + ' ' + score + '점'}
              aria-pressed={scores[i] === score}
              onClick={() => setScores(scores.map((old, index) => index === i ? score : old))}>
              {score <= scores[i] ? <img alt="" src="/figma/review-star.svg" /> : '☆'}
            </button>)}
        </div>
        {validate && !scores[i] && <small role="alert">{label} 별점을 선택해 주세요.</small>}
      </div>)}
      <label>한 줄 평 ({text.length}/50)
        <textarea maxLength={50} value={text} placeholder="솔직한 거주 경험을 남겨주세요."
          onChange={e => setText(e.target.value)} />
      </label>
      {validate && !text.trim() && <small role="alert">한 줄 평을 입력해 주세요.</small>}
      <div className="period-label">거주 기간</div>
      <div className="period-inputs">
        <MonthPicker label="시작 월" value={start} invalid={validate && invalidStart} onChange={setStart} />
        ~
        <MonthPicker label="종료 월" value={end} invalid={validate && (invalidEnd || reversed)} onChange={setEnd} />
      </div>
      {validate && invalidStart && <small role="alert">거주 시작 월을 선택해 주세요.</small>}
      {validate && invalidEnd && <small role="alert">거주 종료 월을 선택해 주세요.</small>}
      {validate && reversed && <small role="alert">종료 월은 시작 월보다 빠를 수 없어요.</small>}
      {failed && <small role="alert">{failed}</small>}
      <button className="review-primary" type="submit" disabled={saving}>{saving ? "등록 중…" : "등록하기"}</button>
    </form>
  </dialog>
}
