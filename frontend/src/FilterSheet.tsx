import { useLayoutEffect, useRef, useState } from 'react'
import { defaultFilters, sorts, types, type Filters, type Range } from './filters'
import './FilterSheet.css'

const sections = ['유형', '월세', '보증금', '정렬'] as const
type Section = typeof sections[number]
const filterKeys: Record<Section, keyof Filters> = { 유형: 'types', 월세: 'rent', 보증금: 'deposit', 정렬: 'sort' }

type Props = { filters: Filters; onApply: (filters: Filters) => void }

export default function FilterSheet({ filters, onApply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [section, setSection] = useState<Section>()
  const [draft, setDraft] = useState(filters)
  const invalid = draft.rent[0] > draft.rent[1] || draft.deposit[0] > draft.deposit[1]
  const active = [
    filters.types.length > 0, filters.rent[0] > 0 || filters.rent[1] < 80,
    filters.deposit[0] > 0 || filters.deposit[1] < 2000, filters.sort !== '거리순',
  ]

  useLayoutEffect(() => {
    if (!section) return
    dialog.current?.showModal()
    dialog.current?.querySelector<HTMLElement>('[data-section]')?.focus()
  }, [section])

  function resetSection() {
    if (!section) return
    const key = filterKeys[section]
    setDraft({ ...draft, [key]: defaultFilters[key] })
  }

  function apply() {
    onApply(draft)
    dialog.current?.close()
  }

  return <>
    <div className="chips">
      {sections.map((label, i) =>
        <button key={label} aria-haspopup="dialog" className={active[i] ? 'active' : ''}
          onClick={() => { setDraft(filters); setSection(label) }}>{label}</button>)}
    </div>
    <dialog ref={dialog} className="filter-dialog" aria-label={section} onClose={() => setSection(undefined)}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
      <form onSubmit={e => { e.preventDefault(); if (!invalid) apply() }}>
        <div className="filter-title">
          <h2>필터</h2>
          <button type="button" aria-label="닫기" onClick={() => dialog.current?.close()}>
            <img src="/figma/close.svg" alt="" />
          </button>
        </div>
        {section === '유형' && <fieldset data-section="유형" tabIndex={-1}>
          <legend>유형 · 복수 선택</legend>
          <div className="choices">
            {types.map(type => {
              const checked = draft.types.includes(type)
              return <button type="button" key={type} aria-pressed={checked}
                onClick={() => setDraft({ ...draft, types: checked
                  ? draft.types.filter(t => t !== type) : [...draft.types, type] })}>{type}</button>
            })}
          </div>
        </fieldset>}
        {(['rent', 'deposit'] as const).map(key => {
          const label = key === 'rent' ? '월세' : '보증금'
          if (label !== section) return null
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
        {section === '정렬' && <fieldset data-section="정렬" tabIndex={-1}>
          <legend>정렬</legend>
          <div className="choices">
            {sorts.map(sort => <button type="button" key={sort} aria-pressed={draft.sort === sort}
              onClick={() => setDraft({ ...draft, sort })}>{sort}</button>)}
          </div>
        </fieldset>}
        {invalid && <small role="alert">하한은 상한 이하로 입력해 주세요.</small>}
        <div className="filter-actions">
          <button type="button" onClick={resetSection}>초기화</button>
          <button type="submit" disabled={invalid}>적용</button>
        </div>
      </form>
    </dialog>
  </>
}
