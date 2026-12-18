import type { useNickname } from './useNickname'

type Props = {
  field: ReturnType<typeof useNickname>
  rowClass: string
  clearError: () => void
}

export function NicknameField({ field, rowClass, clearError }: Props) {
  return <div>
    <label htmlFor="nickname">닉네임</label>
    <div className={rowClass}>
      <input id="nickname" disabled={field.busy} value={field.value} onChange={event => {
        field.change(event.target.value)
        clearError()
      }} />
      <button type="button" disabled={field.busy} onClick={() => { void field.check(); clearError() }}>중복 확인</button>
    </div>
    {(field.checked || field.issue) && <small role={field.issue ? 'alert' : 'status'}>
      {field.issue || '사용 가능한 닉네임이에요.'}
    </small>}
  </div>
}
