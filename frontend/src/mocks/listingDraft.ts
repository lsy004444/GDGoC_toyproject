export const exampleMemo = '정문 7분, 45/500, 벌레 없고 햇빛 잘 듦, 방음 약함, 2월 양도'
export const tagOptions = ['채광 좋음', '벌레 없음', '방음 약함', '풀옵션']
export type DraftFields = { title: string; deposit: string; rent: string; moveIn: string; description: string }

// 시안은 월세/보증금 순서. 보증금과 월세를 명시한 경우 해당 금액을 우선한다.
export function mockDraft(memo: string) {
  if (memo.trim().length < 5 || memo.trim() === '생성 실패') return null
  const pair = memo.match(/(\d+)\s*\/\s*(\d+)/)
  const rent = memo.match(/월세\s*[:：]?\s*(\d+)/)?.[1] ?? pair?.[1]
  const deposit = memo.match(/보증금\s*[:：]?\s*(\d+)/)?.[1] ?? pair?.[2]
  const minutes = memo.match(/(\d+)\s*분/)?.[1]
  const date = memo.match(/(?:(\d{4})년\s*)?(\d{1,2})월/)
  const sunny = /(?:햇빛|채광|햇살)\s*(?:잘|좋|가득)/.test(memo)
  const tags = tagOptions.filter((_, i) =>
    [sunny, /벌레\s*없/.test(memo), /방음\s*약/.test(memo), /풀옵션/.test(memo)][i])
  const room = memo.match(/투룸|오피스텔|분리형 원룸|원룸/)?.[0] ?? '원룸'
  const title = (minutes ? '정문 ' + minutes + '분, ' : '') + (sunny ? '햇살 가득한 ' : '') + room
  const fields: Partial<DraftFields> = {
    title,
    description: memo.trim().split(/[,，]\s*/).filter(part => part !== pair?.[0]).join(' · '),
  }
  if (deposit) fields.deposit = deposit
  if (rent) fields.rent = rent
  if (date && +date[2] >= 1 && +date[2] <= 12) {
    fields.moveIn = (date[1] ?? new Date().getFullYear()) + '년 ' + Number(date[2]) + '월부터'
  }
  const type = memo.includes('룸메') ? '룸메' : memo.includes('양도') ? '양도' : undefined
  return { fields, tags, type }
}
