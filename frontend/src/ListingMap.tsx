import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Campus, Listing } from './mocks/listings'

type KakaoMaps = {
  load: (ready: () => void) => void
  LatLng: new (lat: number, lng: number) => object
  Map: new (element: HTMLElement, options: { center: object; level: number }) => {
    relayout(): void
    getCenter(): object
    setCenter(center: object): void
  }
  CustomOverlay: new (options: {
    map: object; position: object; content: HTMLElement; clickable: boolean; yAnchor: number
  }) => { setMap: (map: object | null) => void }
}

// StrictMode와 상세 페이지에서 돌아오는 경우에도 SDK 요청을 공유한다.
let sdk: Promise<KakaoMaps> | undefined

function loadMaps(key: string) {
  if (sdk) return sdk
  sdk = new Promise<KakaoMaps>((resolve, reject) => {
    const script = document.createElement('script')
    const timer = window.setTimeout(fail, 10000)
    function fail() {
      clearTimeout(timer)
      script.remove()
      reject(new Error('카카오맵을 불러오지 못했습니다.'))
    }
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`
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

type Props = {
  campus: Campus
  listings: Listing[]
  onSelect: (id: string) => void
}

export default function ListingMap({ campus, listings, onSelect }: Props) {
  const initialCampus = useRef(campus)
  const container = useRef<HTMLDivElement>(null)
  const [instance, setInstance] = useState<{
    maps: KakaoMaps
    map: InstanceType<KakaoMaps['Map']>
  } | null>(null)

  useEffect(() => {
    const key = import.meta.env.VITE_KAKAO_MAP_KEY?.trim()
    const element = container.current
    if (!key || !element) return

    let disposed = false
    let observer: ResizeObserver | undefined
    function cleanup() {
      disposed = true
      observer?.disconnect()
      element?.replaceChildren()
    }

    loadMaps(key).then(maps => {
      if (disposed) return
      const map = new maps.Map(element, {
        center: new maps.LatLng(initialCampus.current.lat, initialCampus.current.lng), level: 4,
      })
      // 카드 표시나 포커스 변경으로는 지도 중심을 다시 계산하지 않는다.
      let width = element.clientWidth
      let height = element.clientHeight
      observer = new ResizeObserver(() => {
        if (disposed || (width === element.clientWidth && height === element.clientHeight)) return
        width = element.clientWidth
        height = element.clientHeight
        const center = map.getCenter()
        map.relayout()
        map.setCenter(center)
      })
      observer.observe(element)
      setInstance({ maps, map })
    }).catch(cleanup)
    return cleanup
  }, [])

  useLayoutEffect(() => {
    if (!instance) return
    const { maps, map } = instance
    const overlays: InstanceType<KakaoMaps['CustomOverlay']>[] = []
    map.setCenter(new maps.LatLng(campus.lat, campus.lng))
    for (const item of listings) {
      const button = document.createElement('button')
      button.className = 'price-marker'
      button.textContent = `${item.deposit}/${item.rent}`
      button.onclick = () => onSelect(item.id)
      overlays.push(new maps.CustomOverlay({
        map, content: button, position: new maps.LatLng(item.lat, item.lng),
        clickable: true, yAnchor: 0.5,
      }))
    }
    return () => {
      for (const overlay of overlays) overlay.setMap(null)
    }
  }, [instance, campus, listings, onSelect])

  return (
    <section className="listing-map" aria-label={campus.name + (instance ? ' 주변 카카오맵' : ' 주변 임시 지도')}>
      <div ref={container} className="kakao-map" aria-hidden={!instance} />
      {!instance && <div className={'map ' + campus.id}>
        <span>지도 영역 · {campus.name} 주변</span>
        <b>{campus.name}</b>
        {listings.map(item =>
          <button key={item.id} style={{ left: item.x + '%', top: item.y + '%' }}
            onClick={() => onSelect(item.id)}>
            {item.deposit}/{item.rent}
          </button>)}
        <div className="location"><img src="/figma/pin.svg" alt="" /></div>
      </div>}
    </section>
  )
}
