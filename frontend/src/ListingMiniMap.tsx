import { useEffect, useRef, useState } from 'react'
import { loadMaps, type KakaoMaps } from './kakaoMaps'
import type { Campus } from './mocks/listings'

type Coordinates = { lat: number; lng: number }
type Props = { campus: Campus; position?: Coordinates }

export default function ListingMiniMap({ campus, position }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const initial = useRef(position ?? campus)
  const [failed, setFailed] = useState(false)
  const [instance, setInstance] = useState<{
    maps: KakaoMaps
    map: InstanceType<KakaoMaps['Map']>
  }>()
  const { lat, lng } = position ?? campus
  const hasPosition = !!position

  useEffect(() => {
    const element = container.current
    const key = import.meta.env.VITE_KAKAO_MAP_KEY?.trim()
    if (!element || !key) return
    let disposed = false
    loadMaps(key).then(maps => {
      if (disposed) return
      const map = new maps.Map(element, {
        center: new maps.LatLng(initial.current.lat, initial.current.lng),
        level: 3, draggable: false, zoomable: false,
      })
      setInstance({ maps, map })
    }).catch(() => {
      if (!disposed) setFailed(true)
    })
    return () => {
      disposed = true
      element.replaceChildren()
    }
  }, [])

  useEffect(() => {
    if (!instance) return
    const { maps, map } = instance
    const center = new maps.LatLng(lat, lng)
    map.setCenter(center)
    const marker = hasPosition ? new maps.Marker({ map, position: center, title: '매물 위치' }) : null
    const observer = new ResizeObserver(() => {
      map.relayout()
      map.setCenter(center)
    })
    if (container.current) observer.observe(container.current)
    return () => {
      observer.disconnect()
      marker?.setMap(null)
    }
  }, [instance, lat, lng, hasPosition])

  const unavailable = failed || !import.meta.env.VITE_KAKAO_MAP_KEY?.trim()
  return <section className="listing-mini-map" aria-label={hasPosition ? '매물 위치' : campus.name + ' 주변'}>
    <div ref={container} hidden={unavailable} />
    {!instance && <small role="status">{unavailable
      ? '지도 미리보기를 불러오지 못했어요.' : '지도를 불러오는 중이에요.'}</small>}
  </section>
}
