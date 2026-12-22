import { useEffect, useRef, useState, type FormEvent } from 'react'
import { loadMaps } from './kakaoMaps'
import { DialogHeading } from './Shared'

export type Address = { address: string; lat: number; lng: number }

async function searchAddresses(query: string) {
  const key = import.meta.env.VITE_KAKAO_MAP_KEY?.trim()
  if (!key) throw new Error('지도 설정을 확인해주세요.')
  const maps = await loadMaps(key)
  const geocoder = new maps.services.Geocoder()
  return new Promise<Address[]>((resolve, reject) => {
    const timeout = window.setTimeout(reject, 10000)
    geocoder.addressSearch(query, (rows, status) => {
      window.clearTimeout(timeout)
      if (status === 'ZERO_RESULT') return resolve([])
      if (status !== 'OK') return reject()
      // 도로명이나 행정구역의 중심점은 매물 좌표로 사용하지 않는다.
      resolve(rows.flatMap(row => {
        if (row.address_type !== 'ROAD_ADDR' && row.address_type !== 'REGION_ADDR') return []
        const lat = Number(row.y)
        const lng = Number(row.x)
        if (!row.address_name || !row.x || !row.y || !Number.isFinite(lat) || !Number.isFinite(lng) ||
          Math.abs(lat) > 90 || Math.abs(lng) > 180) return []
        return [{ address: row.address_name, lat, lng }]
      }))
    })
  })
}

type Props = { select: (value: Address) => void; close: () => void }

export default function AddressSearch({ select, close }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Address[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(() => { dialog.current?.showModal() }, [])

  async function search(event: FormEvent) {
    event.preventDefault()
    if (busy || !query.trim()) return
    setBusy(true)
    setResults([])
    setMessage('')
    try {
      const rows = await searchAddresses(query.trim())
      setResults(rows)
      if (!rows.length) setMessage('주소를 찾지 못했어요. 건물 번호나 지번까지 입력해주세요.')
    } catch {
      setMessage('주소 검색에 실패했어요. 연결 상태와 카카오맵 설정을 확인하고 다시 시도해주세요.')
    } finally {
      setBusy(false)
    }
  }

  return <dialog className="address-search" aria-label="주소 검색" ref={dialog}
    onClose={close} onClick={e => { if (e.target === e.currentTarget) dialog.current?.close() }}>
    <form onSubmit={search}>
      <DialogHeading title="주소 검색" icon="contact-close" onClose={() => dialog.current?.close()} />
      <div className="address-query">
        <input autoFocus type="search" aria-label="검색할 주소" placeholder="도로명과 건물 번호 또는 지번"
          value={query} readOnly={busy} onChange={e => {
            setQuery(e.target.value)
            setResults([])
            setMessage('')
          }} />
        <button className="primary" disabled={busy || !query.trim()}>검색</button>
      </div>
      <small role="status">{busy ? '주소를 찾고 있어요…' : message || (results.length
        ? '매물의 기본 주소를 선택해주세요.' : '예시 · 서울 성북구 보문로34다길 2')}</small>
      {results.map(row => <button type="button" className="address-result"
        key={row.address + row.lat + row.lng} onClick={() => {
          select(row)
          dialog.current?.close()
        }}>{row.address}</button>)}
    </form>
  </dialog>
}
