import { useState } from 'react'
import { nicknameTaken } from './mocks/auth'

export function useNickname(original = '') {
  const [value, setValue] = useState(original)
  const [checked, setChecked] = useState(false)
  const name = value.trim()
  const changed = name !== original
  const issue = !name ? '닉네임을 입력해 주세요.'
    : changed && nicknameTaken(name) ? '이미 사용 중인 닉네임이에요.' : ''
  const error = issue || (changed && !checked ? '닉네임 중복 확인을 해 주세요.' : '')
  return { name, value, checked, issue, error, setValue, setChecked }
}
