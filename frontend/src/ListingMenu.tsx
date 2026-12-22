import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { DialogHeading, Toast } from './Shared'
import './ListingMenu.css'

const reasons = ['허위 매물', '이미 거래됨', '연락 링크 오류', '부적절한 내용', '기타']

function Report({ id, finish }: { id: string; finish: (submitted: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const saved = useRef(false)
  const [error, setError] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saved.current) return
    const form = new FormData(event.currentTarget)
    const reason = form.get('reason')
    if (!reason) return setError('신고 사유를 선택해주세요.')
    const detail = String(form.get('detail')).trim()
    try {
      const reports = JSON.parse(localStorage.getItem('daebang.mock-reports') ?? '[]')
      localStorage.setItem('daebang.mock-reports', JSON.stringify([
        ...reports, { listingId: id, reason, detail, createdAt: Date.now() },
      ]))
      saved.current = true
      dialog.current?.close()
    } catch {
      setError('신고를 저장하지 못했어요. 브라우저 저장 공간을 확인해주세요.')
    }
  }

  return <dialog className="report" aria-label="신고하기" ref={dialog}
    onClose={() => finish(saved.current)} onClick={e => {
      if (e.target === e.currentTarget) dialog.current?.close()
    }}>
    <form onSubmit={submit} noValidate>
      <DialogHeading title="신고하기" icon="report-close" onClose={() => dialog.current?.close()} />
      <fieldset>
        <legend>신고 사유를 선택해주세요.</legend>
        {reasons.map(reason => <label key={reason}>
          <input type="radio" name="reason" required value={reason} onChange={() => setError('')} />{reason}
        </label>)}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <label>상세 내용 (선택)<textarea name="detail" placeholder="자세한 내용을 알려주세요." /></label>
      <button className="primary" type="submit">신고하기</button>
    </form>
  </dialog>
}

type MenuProps = {
  id: string; own: boolean; completed: boolean
  onDelete?: () => Promise<void>; onToggleStatus?: () => Promise<void>
}

export default function ListingMenu({ id, own, completed, onDelete, onToggleStatus }: MenuProps) {
  const confirm = useRef<HTMLDialogElement>(null)
  const pending = useRef(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const menu = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [reporting, setReporting] = useState(false)
  const [notice, setNotice] = useState('')

  function close() {
    menu.current?.hidePopover()
    trigger.current?.focus()
  }

  async function remove() {
    if (!onDelete || pending.current || !confirm.current?.open) return
    pending.current = true
    setDeleting(true)
    setError('')
    try {
      await onDelete()
    } catch {
      pending.current = false
      setDeleting(false)
      setError('삭제하지 못했어요. 로그인과 연결 상태를 확인한 뒤 다시 시도해주세요.')
    }
  }

  async function share() {
    close()
    try {
      await navigator.clipboard.writeText(window.location.href)
      setNotice('매물 링크를 복사했어요.')
    } catch {
      setNotice('주소창에서 매물 링크를 복사해주세요.')
    }
  }

  return <div className="listing-menu">
    <button ref={trigger} aria-label="매물 메뉴" popoverTarget="listing-actions"><img src="/figma/more.svg" alt="" /></button>
    <div id="listing-actions" popover="auto" ref={menu} onBeforeToggle={event => {
      const rect = trigger.current!.getBoundingClientRect()
      event.currentTarget.style.top = rect.bottom - 2 + 'px'
      event.currentTarget.style.right = Math.max(12, window.innerWidth - rect.right) + 'px'
    }}>
      {own ? <>
        {onToggleStatus && <button onClick={async () => {
          close()
          try { await onToggleStatus() }
          catch { setNotice('거래 상태를 바꾸지 못했어요. 다시 시도해주세요.') }
        }}>{completed ? '다시 거래중으로' : '거래 완료로 변경'}</button>}
        {(!completed || !onDelete) && <Link to={'/listings/' + id + '/edit'}>수정하기</Link>}
        {onDelete && <button className="delete-action" onClick={() => {
          close()
          setError('')
          confirm.current?.showModal()
        }}>삭제하기</button>}
      </> : <>
        <button onClick={() => { close(); setNotice(''); setReporting(true) }}>신고하기</button>
        <button onClick={share}>공유하기</button>
      </>}
    </div>
    {onDelete && <dialog className="delete-confirm" ref={confirm} aria-labelledby="delete-title"
      aria-describedby="delete-warning" onCancel={event => { if (pending.current) event.preventDefault() }}
      onClose={() => trigger.current?.focus()}>
      <h2 id="delete-title">매물을 삭제할까요?</h2>
      <p id="delete-warning">이 매물의 후기와 열람 기록도 함께 삭제돼요. 삭제한 뒤에는 되돌릴 수 없어요.</p>
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={deleting} onClick={() => confirm.current?.close()}>취소</button>
        <button disabled={deleting} onClick={remove}>{deleting ? '삭제 중…' : '삭제 확인'}</button>
      </div>
    </dialog>}
    {reporting && <Report id={id} finish={submitted => {
      setReporting(false)
      trigger.current?.focus()
      if (submitted) setNotice('신고가 접수됐어요. (테스트)')
    }} />}
    {notice && <Toast message={notice} dismiss={() => setNotice('')} />}
  </div>
}
