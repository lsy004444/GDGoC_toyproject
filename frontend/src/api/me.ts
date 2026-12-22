import { api, unwrap, type ApiResponse } from './client'
import type { AiStatus, ListingStatus, ListingType } from '../listingTypes'
import type { CampusCode } from './session'

export type MyListing = {
  listingId: number; title: string; type: ListingType; deposit: number; rent: number
  thumbnailUrl: string | null; walkMinutes: number; campus: CampusCode; status: ListingStatus; aiStatus: AiStatus
}
export type MyReview = {
  reviewId: number; listingId: number; listingTitle: string; comment: string | null; createdAt: string
}
export type Me = {
  userId: number; email: string; nickname: string; campus: CampusCode; point: number
  criteria: string[]; myListings: MyListing[]; myReviews: MyReview[];
  likedListings: MyListing[]
}

export async function getMe(signal: AbortSignal) {
  const result = await api.get<ApiResponse<Me>>('/users/me', { requiresAuth: true, signal })
  return unwrap(result.data)
}
