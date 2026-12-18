import { typeLabels } from './listingTypes'
import type { Campus, Listing } from './mocks/listings'

export const types = Object.values(typeLabels)
export const sorts = ['거리순', '최신순', '가격순'] as const
export type Range = [number, number]
export type Filters = {
  types: string[]
  rent: Range
  deposit: Range
  sort: typeof sorts[number]
}

export const defaultFilters: Filters = {
  types: [], rent: [0, 80], deposit: [0, 2000], sort: '거리순',
}

export function filterListings(items: Listing[], campus: Campus['id'], filters: Filters) {
  const { types, rent, deposit, sort } = filters
  return items.filter(item =>
    item.status !== 'COMPLETED' && item.aiStatus !== 'HIDDEN' &&
    item.campusId === campus &&
    (!types.length || types.includes(item.type)) &&
    item.rent >= rent[0] && (rent[1] === defaultFilters.rent[1] || item.rent <= rent[1]) &&
    item.deposit >= deposit[0] && (deposit[1] === defaultFilters.deposit[1] || item.deposit <= deposit[1]),
  ).sort((a, b) => {
    if (sort === '최신순') return b.postedAt.localeCompare(a.postedAt)
    if (sort === '가격순') return a.rent - b.rent || a.deposit - b.deposit
    return a.minutes - b.minutes
  })
}
