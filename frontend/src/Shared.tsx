import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { campuses, type Campus } from './mocks/listings'

export function Heading({ title, back }: { title: string; back: string }) {
  useEffect(() => { window.scrollTo(0, 0) }, [title])
  return <header><Link to={back} aria-label="뒤로"><img src="/figma/back.svg" alt="" /></Link>
    <h1>{title}</h1></header>
}

export function CampusPicker({ value, select }: { value: Campus['id']; select: (campus: Campus) => void }) {
  return <div className="campus" role="group" aria-label="캠퍼스 선택">
    {campuses.map(c => <button type="button" key={c.id} aria-pressed={value === c.id}
      onClick={() => select(c)}>{c.name}</button>)}
  </div>
}

type DialogHeadingProps = {
  title: string
  icon: 'write-close' | 'contact-close' | 'report-close'
  onClose: () => void
  className?: string
}

export function DialogHeading({ title, icon, onClose, className = 'contact-heading' }: DialogHeadingProps) {
  return <div className={className}>
    <h2>{title}</h2>
    <button type="button" aria-label="닫기" onClick={onClose}><img src={'/figma/' + icon + '.svg'} alt="" /></button>
  </div>
}

export function Toast({ message, dismiss }: { message: string; dismiss: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(dismiss, 3000)
    return () => window.clearTimeout(timer)
  }, [message, dismiss])
  return <div className="toast" role="status">{message}</div>
}
