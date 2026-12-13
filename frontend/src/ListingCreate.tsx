import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { types } from './filters'
import { campuses } from './mocks/listings'
import { exampleMemo, mockDraft, tagOptions, type DraftFields } from './mocks/listingDraft'
import './ListingCreate.css'

const empty: DraftFields = { title: '', deposit: '', rent: '', moveIn: '', description: '' }
const actions = {
  idle: 'AI로 채우기', loading: 'AI가 정보를 채우는 중이에요…',
  success: 'AI로 다시 채우기', error: '다시 시도하기',
}

function Photos() {
  const [urls, setUrls] = useState<string[]>([])
  const active = useRef(new Set<string>())
  useEffect(() => {
    const photos = active.current
    return () => photos.forEach(url => URL.revokeObjectURL(url))
  }, [])
  return <div>사진 ({urls.length}/10) · 최소 3장
    <div className="photo-strip">
      {urls.length < 10 && <label><img src="/figma/photo-add.svg" alt="" />사진 추가
        <input type="file" accept="image/*" multiple onChange={event => {
          const added = Array.from(event.target.files ?? []).filter(file => file.type.startsWith('image/'))
          for (const file of added.slice(0, 10 - urls.length)) active.current.add(URL.createObjectURL(file))
          setUrls([...active.current])
          event.target.value = ''
        }} />
      </label>}
      {urls.map((url, i) => <button key={url} type="button" aria-label={i + 1 + '번째 사진 삭제'}
        onClick={() => {
          active.current.delete(url)
          URL.revokeObjectURL(url)
          setUrls([...active.current])
        }}>
        <img src={url} alt="" /><span>×</span>
      </button>)}
    </div>
  </div>
}

export default function ListingCreate() {
  const [params] = useSearchParams()
  const initial = campuses.find(c => c.id === params.get('campus')) ?? campuses[0]
  const [campus, setCampus] = useState(initial)
  const [memo, setMemo] = useState('')
  const [status, setStatus] = useState<keyof typeof actions>('idle')
  const [fields, setFields] = useState(empty)
  const [generated, setGenerated] = useState<Partial<DraftFields>>({})
  const [type, setType] = useState(types[0])
  const [tags, setTags] = useState<string[]>([])
  const [custom, setCustom] = useState('')
  const [immediate, setImmediate] = useState(false)
  const edited = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)
  const busy = status === 'loading'

  useEffect(() => {
    window.scrollTo(0, 0)
    return () => window.clearTimeout(timer.current)
  }, [])

  function generate() {
    if (busy || !memo.trim()) return
    setStatus('loading')
    timer.current = window.setTimeout(() => {
      const draft = mockDraft(memo)
      if (!draft) {
        setStatus('error')
        return
      }
      // 생성 요청 이후 입력한 값도 직접 수정한 항목으로 유지한다.
      const next = { ...draft.fields }
      for (const key of Object.keys(empty) as (keyof DraftFields)[]) {
        if (edited.current.has(key)) delete next[key]
      }
      setFields(current => {
        const result = { ...current }
        for (const key of Object.keys(empty) as (keyof DraftFields)[]) {
          if (!edited.current.has(key)) result[key] = next[key] ?? ''
        }
        return result
      })
      setGenerated(next)
      if (!edited.current.has('tags')) setTags(draft.tags)
      if (!edited.current.has('type')) setType(draft.type ?? types[0])
      setStatus('success')
    }, 1200)
  }

  function field(key: keyof DraftFields, label: string, placeholder = '') {
    const input = {
      value: fields[key], placeholder, 'aria-label': label,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const value = event.target.value
        edited.current.add(key)
        setGenerated(current => ({ ...current, [key]: undefined }))
        setFields(current => ({ ...current, [key]: value }))
      },
    }
    const money = key === 'rent' || key === 'deposit'
    return <label className="draft-field">{label}
      <span className={generated[key] ? 'filled' : ''}>
        {key === 'description' ? <textarea {...input} /> :
          <input {...input} inputMode={money ? 'numeric' : 'text'} disabled={key === 'moveIn' && immediate} />}
        {generated[key] && <b aria-hidden="true">AI</b>}
      </span>
    </label>
  }

  function addTag() {
    if (!custom.trim()) return
    edited.current.add('tags')
    setTags([...new Set([...tags, custom.trim()])])
    setCustom('')
  }

  return <main className="create-page">
    <header><Link aria-label="지도로 돌아가기" to={initial.id === 'sujeong' ? '/' : '/?campus=woonjeong'}>
      <img src="/figma/back.svg" alt="" /></Link><h1>매물 등록</h1></header>
    <form onSubmit={e => e.preventDefault()}>
      <section className="draft-box">
        <h2>✧ AI로 작성하기</h2>
        <p role={status === 'error' ? 'alert' : 'status'}>
          {status === 'error' ? '정보를 채우지 못했어요. 메모를 조금 더 자세히 적고 다시 시도해주세요.'
            : status === 'success' ? 'AI가 채운 항목은 보라색으로 표시돼요. 확인 후 수정해주세요.'
            : '메모를 적으면 매물 정보를 채워드려요.'}
        </p>
        <textarea aria-label="매물 메모" placeholder={exampleMemo} value={memo} readOnly={busy}
          onChange={e => setMemo(e.target.value)} />
        <button type="button" disabled={busy || !memo.trim()} aria-busy={busy} onClick={generate}>{actions[status]}</button>
      </section>
      <Photos />
      {field('title', '제목', '매물을 한 줄로 소개해주세요')}
      <div>유형<div className="choices">{types.map(option =>
        <button type="button" key={option} aria-pressed={type === option}
          onClick={() => { edited.current.add('type'); setType(option) }}>{option}</button>)}</div></div>
      <div className="create-pair">{field('deposit', '보증금 (만원)')}{field('rent', '월세 (만원)')}</div>
      <div>{field('moveIn', '입주 가능일')}
        <label className="immediate"><input type="checkbox" checked={immediate} onChange={e => setImmediate(e.target.checked)} />즉시 입주</label>
        <label>종료일 (단기 매물만)<input type="date" disabled={!type.startsWith('단기')} /></label>
      </div>
      <label>주소<input placeholder="주소 검색" /><small>동·호수는 입력하지 않아요.<br />상세 주소는 공개되지 않아요.</small></label>
      <div>기준 캠퍼스
        <div className="campus">{campuses.map(c => <button type="button" key={c.id}
          aria-pressed={campus === c} onClick={() => setCampus(c)}>{c.name}</button>)}</div>
        <div className="sample-map">
          {campus.id === 'sujeong' && <div className="sample-lines">
            <img src="/figma/create-map-line.svg" alt="" /><img src="/figma/create-map-path.svg" alt="" />
          </div>}
          <span>위치 미니맵 · 예시 지도</span>
          <b><img src="/figma/pin.svg" alt="" /> 매물 위치</b>
          <b><img src="/figma/pin.svg" alt="" /> {campus.name} 정문</b>
        </div>
        <small>정문까지 도보 약 7분 · 예시 거리</small>
      </div>
      <div>태그
        <div className="choices">{[...new Set([...tagOptions, ...tags])].map(tag =>
          <button type="button" key={tag} aria-pressed={tags.includes(tag)} onClick={() => {
            edited.current.add('tags')
            setTags(tags.includes(tag) ? tags.filter(t => t !== tag) : [...tags, tag])
          }}>{tag}</button>)}</div>
        <div className="add-tag"><input aria-label="태그 직접 입력" placeholder="태그 직접 입력" value={custom}
          onChange={e => setCustom(e.target.value)} onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); addTag() }
          }} /><button type="button" onClick={addTag}>추가</button></div>
      </div>
      {field('description', '설명', '살면서 느낀 장단점을 솔직하게 알려주세요.')}
      <div><label>연락 링크 (필수)<input type="url" placeholder="https://open.kakao.com/o/..." /></label>
        <small>전화번호 대신 1:1 오픈채팅 링크를 권장해요. 거래가 끝나면 오픈채팅방을 닫아주세요.</small>
        <details><summary>오픈채팅 만드는 방법</summary>카카오톡에서 1:1 오픈채팅방을 만들고 공유 링크를 복사해 붙여 넣어주세요.</details>
      </div>
      <div className="contact-bar"><button className="contact" disabled>등록하기</button></div>
    </form>
  </main>
}
