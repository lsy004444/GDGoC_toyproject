import { useRef, useState, type PointerEvent, type ReactNode } from 'react'

const modes = ['collapsed', 'default', 'expanded'] as const
type Mode = typeof modes[number]
const labels = { collapsed: '헤더만', default: '기본', expanded: '전체 화면' }

export default function ResultsSheet({ count, sort, children }: { count: number; sort: string; children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('default')
  const [position, setPosition] = useState<{ top: number; down: boolean }>()
  const drag = useRef<{ id: number; start: number; top: number; limit: number } | null>(null)
  const sheet = useRef<HTMLElement>(null)
  const index = modes.indexOf(mode)

  function start(event: PointerEvent<HTMLDivElement>) {
    const panel = sheet.current
    if (!panel || !event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = {
      id: event.pointerId, start: event.clientY, top: panel.offsetTop,
      limit: panel.offsetTop + panel.clientHeight - event.currentTarget.offsetHeight,
    }
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    const next = current.top + event.clientY - current.start
    setPosition({ top: Math.max(0, Math.min(current.limit, next)), down: next > current.top })
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    setPosition(undefined)
    if (event.type !== 'pointerup') return
    const distance = current.start - event.clientY
    if (Math.abs(distance) < 24) return
    const next = Math.abs(distance) > current.limit * 0.8 ? 2 : 1
    setMode(modes[Math.max(0, Math.min(2, index + Math.sign(distance) * next))])
  }

  return (
    <section ref={sheet} className="results" data-mode={mode} style={{ top: position?.top }}
      data-reveal-map={mode === 'default' && position?.down}
      data-dragging={!!position} aria-label="지역 매물">
      <div className="sheet-header" onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
        <div className="sheet-handle" role="slider" tabIndex={0} aria-label="매물 목록 높이"
          aria-orientation="vertical" aria-valuemin={0} aria-valuemax={2}
          aria-valuenow={index} aria-valuetext={labels[mode]}
          onKeyDown={event => {
            const keys: Record<string, number> = { ArrowUp: index + 1, ArrowDown: index - 1, Home: 0, End: 2 }
            if (!(event.key in keys)) return
            event.preventDefault()
            setMode(modes[Math.max(0, Math.min(2, keys[event.key]))])
          }} />
        <small>{sort}</small>
        <h2>이 지역 매물&nbsp; {count}개</h2>
        <small>{count ? '학교 근처, 선배들이 직접 공유한 방' : '조건에 맞는 매물이 없어요. 필터를 변경해 보세요.'}</small>
      </div>
      <div className="sheet-list" inert={mode === 'collapsed'}>{children}</div>
    </section>
  )
}
