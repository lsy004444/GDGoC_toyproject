import type { AiStatus, ListingStatus } from '../listingTypes'
export const campuses = [
  { id: 'sujeong', name: '수정캠퍼스', lat: 37.59149, lng: 127.02245 },
  { id: 'woonjeong', name: '운정그린캠퍼스', lat: 37.63205, lng: 127.02714 },
] as const

export type Campus = typeof campuses[number]

// 캠퍼스 주변 테스트 좌표이며 실제 매물 위치와 무관합니다.
export const listings = [
  {
    id: '1', type: '양도', postedAt: '2026-12-01', campusId: 'sujeong', title: '학교 앞 아늑한 분리형 원룸', deposit: 500, rent: 42,
    openChatUrl: 'https://open.kakao.com/o/daebangMock42',
    photo: '/figma/room42.png', minutes: 4, lat: 37.5926, lng: 127.0209, x: 39, y: 24,
    tags: ['분리형', '학교 근처'], status: 'ACTIVE', aiStatus: 'OK', warning: false,
    description: '수정캠퍼스 정문에서 걸어서 4분 거리예요. 주방과 생활 공간이 분리되어 있어요.',
  },
  {
    id: '2', type: '양도', postedAt: '2026-12-02', campusId: 'sujeong', title: '정문 가까운 햇살 가득 원룸', deposit: 500, rent: 45,
    openChatUrl: 'https://open.kakao.com/o/daebangMock45',
    photo: '/figma/room45.png', minutes: 7, lat: 37.5906, lng: 127.0218, x: 55, y: 78,
    tags: ['채광 좋음', '벌레 없음', '방음 약함'], status: 'ACTIVE', aiStatus: 'REVIEW', warning: true,
    description: '학교 정문과 가까워 통학하기 편한 원룸이에요. 낮에 햇빛이 잘 들어오고 벌레 없이 지냈어요. 방음은 조금 아쉬워요. 졸업으로 양도합니다.',
  },
  {
    id: '3', type: '양도', postedAt: '2026-12-03', campusId: 'woonjeong', title: '운정그린 정문 근처 조용한 원룸', deposit: 300, rent: 38,
    photo: '/figma/room42.png', minutes: 5, lat: 37.6314, lng: 127.0259, x: 35, y: 60,
    tags: ['학교 근처', '조용한 골목'], status: 'ACTIVE', aiStatus: 'OK', warning: false,
    description: '운정그린캠퍼스 정문에서 도보 5분 거리예요. 큰길에서 한 블록 들어간 조용한 방이에요.',
  },
] satisfies { status: ListingStatus; aiStatus: AiStatus; campusId: Campus['id']; [key: string]: unknown }[]

export type Listing = Omit<typeof listings[number], 'warning' | 'openChatUrl' | 'status' | 'aiStatus'> & {
  status?: ListingStatus
  aiStatus?: AiStatus
  moveInDate?: string | null
  moveInImmediately?: boolean
  images?: string[]
  isMine?: boolean
  reviewCount?: number
  warning: boolean
  openChatUrl?: string
  userData?: {
    owner: string
    photos: string[]
    address: string
    moveIn: string
    immediate: boolean
    endDate: string
    memo: string
  }
  isLiked?: boolean
}
