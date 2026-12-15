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
      <input id="nickname" value={field.value} onChange={event => {
        field.setValue(event.target.value)
        field.setChecked(false)
        clearError()
      }} />
      <button type="button" onClick={() => { field.setChecked(true); clearError() }}>중복 확인</button>
    </div>
    {field.checked && <small role={field.issue ? 'alert' : 'status'}>
      {field.issue || '사용 가능한 닉네임이에요.'}
    </small>}
  </div>
}
