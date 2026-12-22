type Point = { getLat(): number; getLng(): number }

type PriceOverlay = { setMap(map: object | null): void }
export type Clusterer = {
  addMarkers(overlays: PriceOverlay[]): void
  clear(): void
  setMap(map: object | null): void
}

type AddressResult = {
  address_name: string
  address_type: string
  x: string
  y: string
}

export type KakaoMaps = {
  services: {
    Geocoder: new () => {
      addressSearch(query: string, callback: (rows: AddressResult[], status: string) => void): void
    }
  }
  load: (ready: () => void) => void
  event: {
    addListener(target: object, event: 'idle', handler: () => void): void
    removeListener(target: object, event: 'idle', handler: () => void): void
  }
  LatLng: new (lat: number, lng: number) => object
  Map: new (element: HTMLElement, options: { center: object; level: number; draggable?: boolean; zoomable?: boolean }) => {
    relayout(): void
    getBounds(): { getSouthWest(): Point; getNorthEast(): Point }
    getCenter(): object
    setCenter(center: object): void
  }
  Marker: new (options: { position: object; map: object; title: string }) => { setMap(map: object | null): void }
  CustomOverlay: new (options: {
    position: object; content: HTMLElement; clickable: boolean; yAnchor: number
  }) => PriceOverlay
  MarkerClusterer: new (options: {
    map: object; minLevel: number; gridSize: number; averageCenter: boolean
    styles: Record<string, string>[]
  }) => Clusterer
}

// StrictMode와 상세 페이지에서 돌아오는 경우에도 SDK 요청을 공유한다.
let sdk: Promise<KakaoMaps> | undefined

export function loadMaps(key: string) {
  if (sdk) return sdk
  sdk = new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement('script')
    const timer = window.setTimeout(fail, 10000)
    function fail() {
      clearTimeout(timer)
      script.remove()
      sdk = undefined
      reject(new Error('카카오맵을 불러오지 못했습니다.'))
    }
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false&libraries=clusterer,services`
    script.onerror = fail
    script.onload = () => {
      const maps = (window as Window & { kakao?: { maps?: KakaoMaps } }).kakao?.maps
      if (!maps?.load) return fail()
      try {
        maps.load(() => {
          clearTimeout(timer)
          resolve(maps)
        })
      } catch {
        fail()
      }
    }
    document.head.append(script)
  })
  return sdk
}
