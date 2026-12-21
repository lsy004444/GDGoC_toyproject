import { api, unwrap, type ApiResponse } from './client'
import type { ListingType } from '../listingTypes'

export type DraftResponse = {
  title?: string | null
  type?: ListingType | null
  deposit?: number | null
  rent?: number | null
  availableFrom?: string | null
  tags?: string[] | null
  description?: string | null
  filledFields: string[]
  missingFields: string[]
}

export function validMemo(value: string) {
  const length = value.trim().length
  return length >= 2 && length <= 1000
}

export async function requestListingDraft(memo: string, signal: AbortSignal) {
  if (!validMemo(memo)) throw new Error('메모는 2~1,000자로 입력해주세요.')
  // Spring의 AI 연결 3초, 응답 대기 30초를 고려한다.
  const response = await api.post<ApiResponse<DraftResponse>>(
    '/ai/listing-draft', { memo: memo.trim() }, { requiresAuth: true, signal, timeout: 40000 })
  return unwrap(response.data)
}
