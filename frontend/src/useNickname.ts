import { useState } from 'react'
import { nicknameTaken } from './mocks/auth'
import { available, authError } from './api/auth'
import { remoteAuth } from './api/session'

export function useNickname(original = '') {
  const [value, setValue] = useState(original)
  const [checked, setChecked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [issue, setIssue] = useState('')
  const name = value.trim()
  const changed = name !== original
  const invalid = name.length < 2 || name.length > 10 ? '닉네임은 2~10자로 입력해주세요.' : ''
  const error = issue || invalid || (changed && !checked ? '닉네임 중복 확인을 해 주세요.' : '')

  function change(next: string) {
    setValue(next)
    setChecked(false)
    setIssue('')
  }

  async function check() {
    if (busy) return
    setChecked(false)
    if (invalid) return setIssue(invalid)
    setBusy(true)
    try {
      const ok = !changed || (remoteAuth ? await available(name) : !nicknameTaken(name))
      setIssue(ok ? '' : '이미 사용 중인 닉네임이에요.')
      setChecked(ok)
    } catch (e) { setIssue(authError(e)) }
    finally { setBusy(false) }
  }
  return { name, value, checked, issue, error, busy, check, change }
}
