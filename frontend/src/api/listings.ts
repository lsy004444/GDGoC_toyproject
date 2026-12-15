import { isAxiosError } from 'axios'
import { api } from './client'
import { campuses, listings, type Listing } from '../mocks/listings'
import { loadListings } from '../mocks/listingStore'

export const remoteListings = import.meta.env.VITE_LISTING_SOURCE === 'api'

function path() {
  const value = import.meta.env.VITE_LISTINGS_PATH?.trim()
  if (!api.defaults.baseURL || !value || !/^\/(?!\/)[^?#]+$/.test(value)) {
    throw new Error('매물 API 주소와 경로를 확인해주세요.')
  }
  return value.replace(/\/+$/, '')
}

// 팀 DTO 확정 전 로컬 계약. 화면에서 사용할 필드만 복사하고 소유권 정보는 받지 않는다.
function toListing(raw: unknown): Listing {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid listing')
  const row = raw as Record<string, unknown>
  const { id, title, type, postedAt, deposit, rent, photo, minutes, lat, lng, tags, description, openChatUrl } = row
  const campus = campuses.find(c => c.id === row.campusId)
  if (!campus || (typeof id !== 'string' && typeof id !== 'number') || !/^[\w-]+$/.test(String(id)) ||
      typeof title !== 'string' || typeof type !== 'string' || typeof postedAt !== 'string' ||
      typeof deposit !== 'number' || typeof rent !== 'number' || typeof minutes !== 'number' ||
      typeof lat !== 'number' || Math.abs(lat) > 90 || typeof lng !== 'number' || Math.abs(lng) > 180 ||
      typeof photo !== 'string' || typeof description !== 'string' ||
      !Array.isArray(tags) || !tags.every(tag => typeof tag === 'string')) {
    throw new Error('Invalid listing fields')
  }
  return {
    id: String(id), campusId: campus.id, title, type, postedAt, deposit, rent, minutes, lat, lng,
    photo, description, tags, warning: row.warning === true,
    openChatUrl: typeof openChatUrl === 'string' && /^https:\/\/open\.kakao\.com\/o\/[\w-]+\/?$/.test(openChatUrl)
      ? openChatUrl : undefined,
    x: Math.max(15, Math.min(85, 50 + (lng - campus.lng) * 14000)),
    y: Math.max(15, Math.min(85, 50 - (lat - campus.lat) * 20000)),
  }
}

export async function fetchListings(signal: AbortSignal): Promise<Listing[]> {
  if (!remoteListings) return [...await loadListings(), ...listings]
  const { data } = await api.get<unknown>(path(), { signal })
  if (!Array.isArray(data)) throw new Error('Invalid listing collection')
  return data.map(toListing)
}

export async function fetchDetail(id: string, signal: AbortSignal) {
  if (!/^[\w-]+$/.test(id)) return
  try {
    const { data } = await api.get<unknown>(path() + '/' + encodeURIComponent(id), { signal })
    const item = toListing(data)
    if (item.id !== id) throw new Error('Unexpected listing ID')
    return item
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return
    throw error
  }
}
