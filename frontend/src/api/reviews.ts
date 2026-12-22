import { api, unwrap, type ApiResponse } from './client'
import { listingsPath } from './listings'
import { readSession } from './session'

const keys = ['soundproof', 'bug', 'sunlight', 'water', 'landlord'] as const
type Scores = Record<typeof keys[number], number>
export type ReviewInput = { scores: number[]; text: string; start: string; end: string }
type ReviewItem = {
  reviewId: number; nickname: string; scores: Scores; comment: string | null
  periodStart: string | null; periodEnd: string | null; isMine: boolean; createdAt: string
}

export type AiSummary = {
  byCriteria: { criterion: string; status: 'GOOD' | 'CAUTION' | 'NEUTRAL'; summary: string }[]
  etc: string | null
}
export type ReviewList = {
  reviewCount: number; averages: Scores; locked: boolean; unlockCost: number
  teaser: string | null; reviews: ReviewItem[]
  aiSummary?: AiSummary | null
}

export function scoreValues(scores: Scores) {
  return keys.map(key => scores[key] ?? 0)
}

function path(id: string) {
  if (!/^\d+$/.test(id)) throw new Error('매물 번호를 확인해주세요.')
  return listingsPath + '/' + id + '/reviews'
}

export async function getReviews(id: string, signal: AbortSignal) {
  const result = await api.get<ApiResponse<ReviewList>>(path(id), { signal, requiresAuth: !!readSession() })
  const data = unwrap(result.data)
  if (typeof data.locked !== 'boolean' || !Array.isArray(data.reviews) || !data.averages) {
    throw new Error('후기 목록 응답을 확인해주세요.')
  }
  return data
}

export async function createReview(id: string, input: ReviewInput) {
  const body = {
    scores: Object.fromEntries(keys.map((key, i) => [key, input.scores[i]])),
    comment: input.text, periodStart: input.start.replace('.', '-'), periodEnd: input.end.replace('.', '-'),
  }
  const result = await api.post<ApiResponse<{ reviewId: number; earnedPoint: number; point: number }>>(
    path(id), body, { requiresAuth: true })
  return unwrap(result.data)
}

export async function unlock(id: string) {
  const result = await api.post<ApiResponse<{ usedPoint: number; point: number }>>(
    path(id) + '/unlock', undefined, { requiresAuth: true })
  return unwrap(result.data)
}
