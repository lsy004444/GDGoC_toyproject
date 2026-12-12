import { useRef, useState } from 'react'
import { defaultFilters, sorts, types, type Filters, type Range } from './filters'
import './FilterSheet.css'

type Props = { filters: Filters; onApply: (filters: Filters) => void }

export default function FilterSheet({ filters, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(filters)
  const invalid = draft.rent[0] > draft.rent[1] || draft.deposit[0] > draft.deposit[1]
  const active = [
    filters.types.length > 0, filters.rent[0] > 0 || filters.rent[1] < 80,
    filters.deposit[0] > 0 || filters.deposit[1] < 2000, filters.sort !== '거리순',
  ]

  function open(label: string) {
    setDraft(filters)
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>('[data-section="' + label + '"]')?.focus()
  }

  function apply(value: Filters) {
    onApply(value)
    dialog.current?.close()
  }

  return <>
    <div className="chips">
      {['유형', '월세', '보증금', '정렬'].map((label, i) =>
        <button key={label} aria-haspopup="dialog" className={active[i] ? 'active' : ''}
          onClick={() => open(label)}>{label} ﹀</button>)}
    </div>
    <dialog ref={dialog} className="filter-dialog" aria-label="필터"
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <form onSubmit={e => { e.preventDefault(); if (!invalid) apply(draft) }}>
        <div className="filter-title">
          <h2>필터</h2>
          <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}>
            <img src="/figma/close.svg" alt="" />
          </button>
        </div>
        <fieldset data-section="유형" tabIndex={-1}>
          <legend>유형 · 복수 선택</legend>
          <div className="choices">
            {types.map(type => {
              const checked = draft.types.includes(type)
              return <button type="button" key={type} aria-pressed={checked}
                onClick={() => setDraft({ ...draft, types: checked
                  ? draft.types.filter(t => t !== type) : [...draft.types, type] })}>{type}</button>
            })}
          </div>
        </fieldset>
        {(['rent', 'deposit'] as const).map(key => {
          const label = key === 'rent' ? '월세' : '보증금'
          const [min, max] = draft[key]
          return <div className="amount" key={key} data-section={label} tabIndex={-1}>
            <span>{label} ·</span>
            {(['하한', '상한'] as const).map((bound, i) =>
              <label key={bound}>{i === 1 && ' ~ '}
                <input type="number" inputMode="numeric" required aria-label={label + ' ' + bound}
                  min={0} max={defaultFilters[key][1]} value={Number.isNaN(draft[key][i]) ? '' : draft[key][i]}
                  onChange={e => {
                    const range: Range = [min, max]
                    range[i] = e.target.valueAsNumber
                    setDraft({ ...draft, [key]: range })
                  }} />
              </label>)}
            만원
          </div>
        })}
        <fieldset data-section="정렬" tabIndex={-1}>
          <legend>정렬</legend>
          <div className="choices">
            {sorts.map(sort => <button type="button" key={sort} aria-pressed={draft.sort === sort}
              onClick={() => setDraft({ ...draft, sort })}>{sort}</button>)}
          </div>
        </fieldset>
        {invalid && <small role="alert">하한은 상한 이하로 입력해 주세요.</small>}
        <div className="filter-actions">
          <button type="button" onClick={() => apply(defaultFilters)}>초기화</button>
          <button type="submit" disabled={invalid}>적용</button>
        </div>
      </form>
    </dialog>
  </>
}
