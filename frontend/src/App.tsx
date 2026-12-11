import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import { findListing, listings, type Listing } from './mocks/listings'
import './App.css'

function Icon({ name }: { name: string }) {
  return <img src={`/figma/${name}.svg`} alt="" />
}

function Price({ item, detail = false }: { item: Listing; detail?: boolean }) {
  return <strong>{detail && '보증금 '}{item.deposit} / {detail && '월세 '}{item.rent} <small>만원</small></strong>
}

function Warning() {
  return <span className="warning">⚠ 확인 필요</span>
}

function MapPage() {
  const [selectedId, setSelectedId] = useState<string>()
  const selected = findListing(selectedId)
  const dialog = useRef<HTMLDialogElement>(null)

  function openPreview(id: string) {
    setSelectedId(id)
    dialog.current?.showModal()
  }

  return (
    <main>
      <header><Icon name="school" /><h1>성신여대</h1><Icon name="user" /></header>
      <section className="filters">
        <div className="campus"><b>수정캠퍼스</b><span>운정그린캠퍼스</span></div>
        <div className="chips">{['유형', '월세', '보증금', '정렬'].map(label =>
          <button disabled key={label}>{label} ﹀</button>)}</div>
      </section>
      <section className="map" aria-label="수정캠퍼스 주변 임시 지도">
        <span>지도 영역 · 수정캠퍼스 주변</span>
        <b>수정캠퍼스</b>
        {listings.map(item =>
          <button key={item.id} style={{ left: item.x + '%', top: item.y + '%' }}
            onClick={() => openPreview(item.id)}>
            {item.deposit}/{item.rent}
          </button>)}
        <div className="location"><Icon name="pin" /></div>
      </section>
      <section className="results">
        <small>거리순</small>
        <h2>이 지역 매물&nbsp; {listings.length}개</h2>
        <small>학교 근처, 선배들이 직접 공유한 방</small>
        {listings.map(item =>
          <button className="row" key={item.id} onClick={() => openPreview(item.id)}>
            <img className="thumb" src={item.photo} alt="" />
            <span>
              <Price item={item} />{item.warning && <Warning />}
              <span className="title">{item.title}</span>
              <small>양도 ・ 수정 정문 도보 약 {item.minutes}분</small>
            </span>
            <Icon name="next" />
          </button>)}
      </section>
      <dialog ref={dialog} aria-label="매물 미리보기" onClose={() => setSelectedId(undefined)}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
        {selected && <article>
          <button aria-label="닫기" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
          <h2>매물 미리보기</h2>
          <img className="photo" src={selected.photo} alt={selected.title} />
          <Price item={selected} />
          <p>{selected.title}</p>
          <p>양도 · 도보 약 {selected.minutes}분</p>
          <Link to={`/listings/${selected.id}`}>매물 상세 보기<Icon name="forward" /></Link>
        </article>}
      </dialog>
    </main>
  )
}

function ListingDetail() {
  const { listingId } = useParams()
  useEffect(() => { window.scrollTo(0, 0) }, [listingId])
  const item = findListing(listingId)
  if (!item) return <main className="info">매물을 찾을 수 없습니다. <Link to="/">지도로 돌아가기</Link></main>

  return (
    <main>
      <header><Link aria-label="지도로 돌아가기" to="/"><Icon name="back" /></Link>
        <h1>매물 상세</h1><Icon name="heart" /><Icon name="more" /></header>
      <img className="photo" src={item.photo} alt={item.title} />
      <div className="tabs"><b>매물 정보</b><button disabled>실거주 후기</button></div>
      <section className="info">
        <span className="type">양도</span>{item.warning && <Warning />}
        <h2>{item.title}</h2>
        <Price item={item} detail />
        <p>입주 가능일　협의</p>
        <p><Icon name="pin" /> 수정캠퍼스 정문까지 도보 약 {item.minutes}분</p>
        <div className="area" />
        <small>개인정보 보호를 위해 대략적인 위치만 표시해요.</small>
        <p>{item.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</p>
        <p>{item.description}</p>
        <footer><Icon name="user" /> 성신자취생　<small>학교 메일 인증 완료</small></footer>
      </section>
      <button className="contact" disabled>작성자에게 연락하기</button>
    </main>
  )
}

export default function App() {
  return <BrowserRouter>
    <Routes>
      <Route path="/" element={<MapPage />} />
      <Route path="/listings/:listingId" element={<ListingDetail />} />
    </Routes>
  </BrowserRouter>
}
