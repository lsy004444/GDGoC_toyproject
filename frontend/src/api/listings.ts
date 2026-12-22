import { isAxiosError } from 'axios'
import { api, unwrap, type ApiResponse } from './client'
import { campusCode, campusId, readSession, type CampusCode } from './session'
import { campuses, listings, type Campus, type Listing } from '../mocks/listings'
import { loadListings } from '../mocks/listingStore'
import { typeCode, typeLabels, type AiStatus, type ListingStatus, type ListingType } from '../listingTypes'
import { defaultFilters, type Filters } from '../filters'
import type { Viewport } from '../ListingMap'

export const remoteListings = import.meta.env.VITE_LISTING_SOURCE === 'api'
export const listingsPath = import.meta.env.VITE_LISTINGS_PATH?.trim().replace(/\/+$/, '') || '/listings'

export async function deleteListing(id: string) {
  if (!/^\d+$/.test(id)) throw new Error('매물 번호를 확인해주세요.')
  const result = await api.delete<{ success: boolean; message?: string }>(
    listingsPath + '/' + id, { requiresAuth: true })
  if (result.data?.success !== true) throw new Error('매물 삭제에 실패했어요.')
}

export async function changeListingStatus(id: string, status: ListingStatus) {
  const result = await api.patch<{ success: boolean }>(
      listingsPath + '/' + id + '/status', { status }, { requiresAuth: true })
  if (result.data?.success !== true) throw new Error('거래 상태를 바꾸지 못했어요.')
}

type CreateListing = {
  title: string; type: ListingType; deposit: number; rent: number
  moveInDate: string | null; moveInImmediately: boolean
  address: string; lat: number; lng: number; campus: CampusCode
  images: string[]; tags: string[]; description: string; contactLink: string
}

export async function createListing(body: CreateListing) {
  const result = await api.post<ApiResponse<{ listingId: number; walkMinutes: number }>>(
    listingsPath, body, { requiresAuth: true })
  const { listingId } = unwrap(result.data)
  if (!Number.isSafeInteger(listingId) || listingId <= 0) throw new Error('매물 번호를 확인해주세요.')
  return listingId
}

type Editable = Omit<CreateListing, 'address' | 'lat' | 'lng' | 'campus'>

export async function updateListing(item: Listing, next: Editable, location: Pick<CreateListing, 'address' | 'lat' | 'lng'> | null) {
  if (!item.isMine || !/^\d+$/.test(item.id)) throw new Error('수정할 수 없는 매물이에요.')
  const changes: Partial<CreateListing> = location ? { ...location } : {}
  if (next.title !== item.title) changes.title = next.title
  if (next.type !== typeCode(item.type)) changes.type = next.type
  if (next.deposit !== item.deposit) changes.deposit = next.deposit
  if (next.rent !== item.rent) changes.rent = next.rent
  if (next.moveInImmediately !== item.moveInImmediately) changes.moveInImmediately = next.moveInImmediately
  if (!next.moveInImmediately && next.moveInDate !== item.moveInDate) changes.moveInDate = next.moveInDate
  if (next.description !== item.description) changes.description = next.description
  if (next.contactLink !== item.openChatUrl) changes.contactLink = next.contactLink
  if (JSON.stringify(next.tags) !== JSON.stringify(item.tags)) changes.tags = next.tags
  if (JSON.stringify(next.images) !== JSON.stringify(item.images)) changes.images = next.images
  if (!Object.keys(changes).length) return item.id

  const result = await api.patch<ApiResponse<{ listingId: number; walkMinutes: number }>>(
    listingsPath + '/' + item.id, changes, { requiresAuth: true })
  if (String(unwrap(result.data).listingId) !== item.id) throw new Error('수정된 매물 번호를 확인해주세요.')
  return item.id
}

type ListItem = {
  listingId: number; title: string; type: ListingType; deposit: number; rent: number
  thumbnailUrl: string | null; lat: number; lng: number; campus: CampusCode
  walkMinutes: number; aiStatus: AiStatus
}
type Detail = Omit<ListItem, 'thumbnailUrl'> & {
  status: ListingStatus; images: string[]; tags: string[]; description: string | null
  contactLink: string; moveInDate: string | null; moveInImmediately: boolean
  reviewCount: number; isMine: boolean; createdAt: string; isLiked: boolean
}

function toListing(row: ListItem | Detail): Listing {
  const detail = 'images' in row ? row : undefined
  const id = campusId(row.campus)
  const campus = campuses.find(c => c.id === id)!
  const { lat, lng, aiStatus } = row
  if (!Number.isSafeInteger(row.listingId) || typeof row.title !== 'string' ||
      ![lat, lng, row.rent, row.deposit, row.walkMinutes].every(Number.isFinite) ||
      !['OK', 'REVIEW', 'HIDDEN'].includes(aiStatus) ||
      (detail && !['ACTIVE', 'COMPLETED'].includes(detail.status))) {
    throw new Error('매물 응답을 확인해주세요.')
  }
  const link = detail?.contactLink
  return {
    id: String(row.listingId), campusId: id, title: row.title, type: typeLabels[typeCode(row.type)],
    deposit: row.deposit, rent: row.rent, minutes: row.walkMinutes, lat, lng,
    photo: ('thumbnailUrl' in row ? row.thumbnailUrl : row.images[0]) ?? '/figma/house-placeholder.svg',
    images: detail?.images.length ? detail.images : undefined,
    postedAt: detail?.createdAt ?? '', description: detail?.description ?? '', tags: detail?.tags ?? [],
    status: detail?.status ?? 'ACTIVE', aiStatus, warning: aiStatus === 'REVIEW',
    isMine: detail?.isMine, isLiked: detail?.isLiked, reviewCount: detail?.reviewCount,
    moveInDate: detail?.moveInDate, moveInImmediately: detail?.moveInImmediately,
    openChatUrl: link?.startsWith('https://open.kakao.com/') ? link : undefined,
    x: Math.max(15, Math.min(85, 50 + (lng - campus.lng) * 14000)),
    y: Math.max(15, Math.min(85, 50 - (lat - campus.lat) * 20000)),
  }
}

export async function localListings(): Promise<Listing[]> {
  if (remoteListings) return []
  const rows: Listing[] = [...await loadListings(), ...listings]
  return rows.map(row => ({
    ...row, type: typeLabels[typeCode(row.type)], status: row.status ?? 'ACTIVE',
    aiStatus: row.aiStatus ?? (row.warning ? 'REVIEW' : 'OK'),
    moveInImmediately: row.moveInImmediately ?? row.userData?.immediate ?? false,
  }))
}

export async function fetchListings(campus: Campus, bounds: Viewport | undefined, filters: Filters, signal: AbortSignal) {
  // SDK 로드 전과 임시 지도에서는 캠퍼스 주변 범위로 시작한다.
  const { south, west, north, east } = bounds ?? {
    south: campus.lat - 0.01, west: campus.lng - 0.01, north: campus.lat + 0.01, east: campus.lng + 0.01,
  }
  const sort = { 거리순: 'DISTANCE', 최신순: 'LATEST', 가격순: 'PRICE' }[filters.sort]
  const { rent, deposit, types } = filters
  const params = {
    campus: campusCode[campus.id], swLat: south, swLng: west, neLat: north, neLng: east,
    types: types.length ? types.map(typeCode).join(',') : undefined, sort,
    rentMin: rent[0], rentMax: rent[1] === defaultFilters.rent[1] ? undefined : rent[1],
    depositMin: deposit[0], depositMax: deposit[1] === defaultFilters.deposit[1] ? undefined : deposit[1],
  }
  const result = await api.get<ApiResponse<{ totalCount: number; listings: ListItem[] }>>(listingsPath, { params, signal })
  return unwrap(result.data).listings.map(toListing).filter(item => item.campusId === campus.id && item.aiStatus !== 'HIDDEN')
}

export async function fetchDetail(id: string, signal: AbortSignal) {
  if (!/^\d+$/.test(id)) return
  try {
    const result = await api.get<ApiResponse<Detail>>(listingsPath + '/' + id, { signal, requiresAuth: !!readSession() })
    const item = toListing(unwrap(result.data))
    if (item.id !== id) throw new Error('매물 ID를 확인해주세요.')
    return item
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return
    throw error
  }
}
