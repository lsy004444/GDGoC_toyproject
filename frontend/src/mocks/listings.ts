// 수정캠퍼스 주변 테스트 좌표이며 실제 매물 위치와 무관합니다.
export const listings = [
  {
    id: '1', title: '학교 앞 아늑한 분리형 원룸', deposit: 500, rent: 42,
    photo: '/figma/room42.png', minutes: 4, lat: 37.5926, lng: 127.0209, x: 39, y: 24,
    tags: ['분리형', '학교 근처'], warning: false,
    description: '수정캠퍼스 정문에서 걸어서 4분 거리예요. 주방과 생활 공간이 분리되어 있어요.',
  },
  {
    id: '2', title: '정문 가까운 햇살 가득 원룸', deposit: 500, rent: 45,
    photo: '/figma/room45.png', minutes: 7, lat: 37.5906, lng: 127.0218, x: 55, y: 78,
    tags: ['채광 좋음', '벌레 없음', '방음 약함'], warning: true,
    description: '학교 정문과 가까워 통학하기 편한 원룸이에요. 낮에 햇빛이 잘 들어오고 벌레 없이 지냈어요. 방음은 조금 아쉬워요. 졸업으로 양도합니다.',
  },
]

export type Listing = typeof listings[number]

export function findListing(id?: string) {
  return listings.find(listing => listing.id === id)
}
