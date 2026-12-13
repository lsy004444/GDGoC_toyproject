import { activeEmail } from './auth'

export const criteria = ['방음', '벌레', '채광', '수압', '집주인']

type Review = { period: string; rating: number; text: string }
type ReviewGroup = {
  noiseWarnings: number
  scores: number[]
  summary: string[]
  comments: Review[]
}

export const reviews: Partial<Record<string, ReviewGroup>> = {
  '1': {
    noiseWarnings: 0,
    scores: [4, 4, 5, 3, 4],
    summary: ['창문을 닫으면 조용해요.', '방충망이 잘 설치돼 있어요.', '오후까지 방이 밝아요.', '아침에 수압이 약해지기도 해요.', '수리 요청에 빠르게 답해 줘요.'],
    comments: [
      { period: '2025.03~2026.02', rating: 4, text: '정문이 가까워서 아침 수업 가기 편했어요. 주방이 분리돼서 음식 냄새도 덜 나요.' },
      { period: '2024.03~2025.02', rating: 4, text: '창문을 닫으면 조용하고 햇빛이 잘 들어요. 아침에는 수압이 조금 약했어요.' },
    ],
  },
  '2': {
    noiseWarnings: 2,
    scores: [3, 5, 5, 4, 4],
    summary: ['옆방 통화 소리까지 들린다는 후기가 2건 있어요.', '3명 모두 벌레를 못 봤다고 했어요.', '햇빛이 잘 들어요.', '샤워할 때 수압이 일정해요.', '집주인과 연락이 잘 돼요.'],
    comments: [
      { period: '2025.03~2026.02', rating: 3, text: '옆방 통화 소리가 다 들려서 이어플러그 필수예요. 대신 벌레는 1년 동안 한 번도 못 봤어요.' },
      { period: '2024.09~2025.08', rating: 4, text: '햇빛이 정말 잘 들어요. 밤에 옆방 통화 소리는 좀 들리는 편이에요. 벌레는 못 봤어요.' },
      { period: '2023.03~2024.02', rating: 4, text: '수압도 좋고 벌레도 없었어요. 집주인분이 수리 요청에 빨리 답해 주셨어요.' },
    ],
  },
}

export const unlockCost = 50
function storageKey() {
  const email = activeEmail()
  return email ? 'daebang.mock-account.' + email : 'daebang.test-account.v1'
}
export const reviewReward = 200
export type WrittenReview = { scores: number[]; text: string; period: string }
export type Account = {
  points: number
  unlocked: string[]
  written: Partial<Record<string, WrittenReview>>
}

export function readAccount(): Account {
  const saved = localStorage.getItem(storageKey())
  return { points: 100, unlocked: [], written: {}, ...(saved ? JSON.parse(saved) : {}) }
}

export function submitReview(id: string, review: WrittenReview): Account {
  // 같은 계정과 매물의 중복 제출을 저장 직전에 다시 확인한다.
  const account = readAccount()
  if (account.written[id]) return account
  const updated = {
    ...account,
    points: account.points + reviewReward,
    written: { ...account.written, [id]: review },
  }
  localStorage.setItem(storageKey(), JSON.stringify(updated))
  return updated
}

export function unlockReviews(id: string): Account {
  const account = readAccount()
  if (!reviews[id]?.comments.length || account.unlocked.includes(id) || account.points < unlockCost) {
    return account
  }
  const updated = { ...account, points: account.points - unlockCost, unlocked: [...account.unlocked, id] }
  localStorage.setItem(storageKey(), JSON.stringify(updated))
  return updated
}
