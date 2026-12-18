export const typeLabels = {
  TRANSFER: '양도',
  SHORT_2W: '단기 2주 이하',
  SHORT_1M: '단기 2주~1달',
  SHORT_3M: '단기 1~3달',
  ROOMMATE: '룸메',
} as const
export type ListingType = keyof typeof typeLabels
export type AiStatus = 'OK' | 'REVIEW' | 'HIDDEN'
export type ListingStatus = 'ACTIVE' | 'COMPLETED'

export function typeCode(label: string): ListingType {
  if (label === '단기 1달~3달') return 'SHORT_3M'
  const key = (Object.keys(typeLabels) as ListingType[]).find(k => k === label || typeLabels[k] === label)
  if (!key) throw new Error('알 수 없는 매물 유형입니다.')
  return key
}
