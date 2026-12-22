import { readSession, remoteAuth } from './api/session'
import { DialogHeading } from './Shared'
import ListingMenu from './ListingMenu'
import FilterSheet from './FilterSheet'
import { ownerId } from './mocks/listingStore'
import { refreshAccount, useAccount } from './accountStore'
import MyPage from './MyPage'
import ListingCreate from './ListingCreate'
import { Login, Signup, SignupComplete } from './AuthScreens'
import { defaultFilters, filterListings, type Filters } from './filters'
import Reviews from './Reviews'
import { reviewReward, reviews } from './mocks/reviews'
import ResultsSheet from './ResultsSheet'
import ListingMap, { type Viewport } from './ListingMap'
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { campuses, type Campus, type Listing } from './mocks/listings'
import './App.css'
import { setLiked } from './api/likes'
import ListingMiniMap from './ListingMiniMap'
import { changeListingStatus, deleteListing, fetchDetail, fetchListings, localListings, remoteListings } from './api/listings'

function Icon({ name }: { name: string }) {
  return <img src={`/figma/${name}.svg`} alt="" />
}

function Price({ item, detail = false }: { item: Listing; detail?: boolean }) {
  return <strong>{detail && '보증금 '}{item.deposit} / {detail && '월세 '}{item.rent} <small>만원</small></strong>
}

function Warning() {
  return <span className="warning">⚠ 확인 필요</span>
}

function campusPath(id: Campus['id']) {
  return id === 'sujeong' ? '/' : '/?campus=' + id
}

function MapPage({ listings, filters, onApply }: { listings: Listing[]; filters: Filters; onApply: (value: Filters) => void }) {
  const [params] = useSearchParams()
  const loggedIn = useAccount(state => !!state.email)
  const campus = campuses.find(c => c.id === params.get('campus')) ?? campuses[0]
  const [viewport, setViewport] = useState<Viewport>()
  const [remote, setRemote] = useState<Listing[]>([])
  const [requestFailed, setRequestFailed] = useState(false)
  useEffect(() => {
    if (!remoteListings) return
    const controller = new AbortController()
    fetchListings(campus, viewport, filters, controller.signal).then(rows => {
      if (controller.signal.aborted) return
      setRemote(rows)
      setRequestFailed(false)
    }).catch(() => {
      if (controller.signal.aborted) return
      setRemote([])
      setRequestFailed(true)
    })
    return () => controller.abort()
  }, [campus, viewport, filters])
  const filteredListings = useMemo(
      () => remoteListings ? remote.filter(row => row.campusId === campus.id) : filterListings(listings, campus.id, filters), [campus, filters, listings, remote],
  )
  // 지도는 필터 결과 전체를 유지하고 목록만 현재 화면으로 제한한다.
  const visibleListings = viewport ? filteredListings.filter(item =>
      item.lat >= viewport.south && item.lat <= viewport.north &&
      item.lng >= viewport.west && item.lng <= viewport.east,
  ) : filteredListings
  const [selectedId, setSelectedId] = useState<string>()
  const selected = filteredListings.find(item => item.id === selectedId)
  const dialog = useRef<HTMLDialogElement>(null)

  const openPreview = useCallback((id: string) => {
    setSelectedId(id)
  }, [])

  useLayoutEffect(() => {
    if (selected) dialog.current?.showModal()
  }, [selected])

  return (
      <main className="map-page">
        <header><Icon name="school" /><h1>성신여대</h1><Link to={loggedIn ? "/me" : "/login"} aria-label={loggedIn ? "마이페이지" : "로그인"}><Icon name="user" /></Link></header>
        <section className="filters">
          <nav className="campus" aria-label="캠퍼스 선택">
            {campuses.map(option =>
                <Link key={option.id} to={campusPath(option.id)} replace
                      aria-current={campus.id === option.id ? 'page' : undefined}>
                  {option.name}
                </Link>)}
          </nav>
          <FilterSheet filters={filters} onApply={onApply} />
        </section>
        <ListingMap campus={campus} listings={filteredListings} onViewport={setViewport} onSelect={openPreview} />
        <ResultsSheet key={campus.id} sort={filters.sort} count={visibleListings.length}>
          {requestFailed && <p role="alert">매물 조회에 실패했어요. 지도 이동 시 다시 시도합니다.</p>}
          {visibleListings.map(item =>
              <button className="row" key={item.id} onClick={() => openPreview(item.id)}>
                <img className="thumb" src={item.photo} alt="" />
                <span>
              <Price item={item} />{item.warning && <Warning />}
                  <span className="title">{item.title}</span>
              <small>{item.type} ・ {campus.name} 정문 도보 약 {item.minutes}분</small>
            </span>
                <Icon name="next" />
              </button>)}
        </ResultsSheet>
        {(!remoteListings || remoteAuth) && <Link className="create-link" to={remoteListings && !loggedIn ? '/login' : '/listings/new?campus=' + campus.id}>
          <Icon name="plus" /> 등록
        </Link>}
        <dialog className="listing-preview" ref={dialog} aria-label="매물 미리보기" onClose={() => setSelectedId(undefined)}
                onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
          {selected && <article>
            <button aria-label="닫기" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
            <h2>매물 미리보기</h2>
            <img className="photo" src={selected.photo} alt={selected.title} />
            <Price item={selected} />
            <p>{selected.title}</p>
            <p>{selected.type} · 도보 약 {selected.minutes}분</p>
            <Link state={{ campusId: selected.campusId }} to={`/listings/${selected.id}`}>매물 상세 보기<Icon name="forward" /></Link>
          </article>}
        </dialog>
      </main>
  )
}

const contactNotes = [
  '이 서비스는 매물 정보와 후기 공유만 제공해요',
  '방은 꼭 직접 확인하고, 계약은 공인중개사(부동산)를 통해 진행하세요',
  '계약 전 입금·선입금 요청은 거절하세요',
]

function ListingContact({ url }: { url?: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = () => dialog.current?.close()
  const loggedIn = useAccount(state => !!state.email)
  const navigate = useNavigate()
  const needLogin = remoteAuth && !loggedIn

  return <>
    <div className="contact-bar">
      <button className="contact" aria-haspopup={needLogin ? undefined : 'dialog'}
              onClick={() => needLogin ? navigate('/login') : dialog.current?.showModal()}>
        {needLogin ? '로그인하고 연락하기' : '작성자에게 연락하기'}
      </button>
    </div>
    <dialog className="contact-dialog" ref={dialog} aria-label="작성자에게 연락하기"
            onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="contact-panel">
        <DialogHeading title="작성자에게 연락하기" icon="contact-close" onClose={close} />
        {url ? <ul>
          {contactNotes.map((note, i) =>
              <li key={note}><Icon name={`contact-check${i + 1}`} />{note}</li>)}
        </ul> : <p>작성자가 등록한 연락 정보가 없어요.</p>}
        <div className="contact-actions">
          <button onClick={close}>{url ? '취소' : '확인'}</button>
          {url && <a href={url} target="_blank" rel="noopener noreferrer" onClick={close}>오픈채팅 열기</a>}
        </div>
      </div>
    </dialog>
  </>
}

function DetailGallery({ item }: { item: Listing }) {
  const [index, setIndex] = useState(0)
  const placeholder = '/figma/house-placeholder.svg'
  const photos = (item.userData?.photos ?? item.images ?? [item.photo])
      .filter(src => src && src !== placeholder)

  return <div className="detail-gallery">
    {item.status === 'COMPLETED' && <span className="completed-badge">거래 완료</span>}
    <div className="detail-photos" onScroll={event => {
      const { scrollLeft, clientWidth } = event.currentTarget
      if (clientWidth) setIndex(Math.max(0, Math.round(scrollLeft / clientWidth)))
    }}>
      {photos.length ? photos.map((src, i) =>
              <img key={i} className="photo" src={src} alt={item.title + ' 사진 ' + (i + 1)} />)
          : <img className="photo" src={placeholder} alt="등록된 사진이 없어요" />}
    </div>
    {photos.length > 0 && <span className="photo-count" aria-live="polite">
      {Math.min(index + 1, photos.length)}/{photos.length}
    </span>}
  </div>
}

function DetailFrame({ campusId, children, actions }: {
  campusId?: Campus['id']; children: ReactNode; actions?: ReactNode
}) {
  const { state, pathname } = useLocation()
  const back = campusPath(campusId ?? state?.campusId ?? 'sujeong')
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return <main className="listing-detail">
    <header>
      <Link aria-label="지도로 돌아가기" to={back}><Icon name="back" /></Link>
      <h1>매물 상세</h1>
      {actions}
    </header>
    {children}
  </main>
}

function LikeButton({ item }: { item: Listing }) {
  const [liked, setLikedState] = useState(!!item.isLiked)
  const [busy, setBusy] = useState(false)
  useEffect(() => setLikedState(!!item.isLiked), [item.id, item.isLiked])

  if (!remoteListings) return <Icon name="heart" />

  return <button type="button" aria-pressed={liked} aria-label={liked ? '찜 취소' : '찜하기'} disabled={busy}
                 style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', lineHeight: 0 }}
                 onClick={async () => {
                   if (!readSession()) return alert('로그인 후 찜할 수 있어요.')
                   setBusy(true)
                   try { setLikedState(await setLiked(item.id, !liked)) }
                   catch { alert('찜하지 못했어요. 다시 시도해주세요.') }
                   finally { setBusy(false) }
                 }}>
    <img src={liked ? '/figma/heart-on.svg' : '/figma/heart-off.svg'} alt="" width={26} height={26} />
  </button>
}

function ListingDetail({ items }: { items: Listing[] }) {
  const navigate = useNavigate()
  const { account, setAccount, email: accountEmail } = useAccount()
  const { listingId } = useParams()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const [serverCount, setServerCount] = useState<number>()
  const reviewing = (!remoteAuth || remoteListings) && params.get('tab') === 'reviews'
  const item = items.find(row => row.id === listingId)
  if (!item) return <DetailFrame><p className="info" role="alert">매물을 찾을 수 없습니다. <Link to="/">지도로 돌아가기</Link></p></DetailFrame>

  return (
      <DetailFrame campusId={item.campusId} actions={<>
        <LikeButton item={item} />
        <ListingMenu key={item.id} id={item.id} own={remoteListings ? !!item.isMine : item.userData?.owner === ownerId()}
                     completed={item.status === 'COMPLETED'}
                     onDelete={remoteListings && item.isMine ? async () => {
                       await deleteListing(item.id)
                       navigate(campusPath(item.campusId), { replace: true })
                     } : undefined}
                     onToggleStatus={remoteListings && item.isMine ? async () => {
                       await changeListingStatus(item.id, item.status === 'COMPLETED' ? 'ACTIVE' : 'COMPLETED')
                       window.location.reload()
                     } : undefined}/>
      </>}>
        <DetailGallery key={item.id} item={item} />
        <div className="tabs">
          <button aria-pressed={!reviewing} onClick={() => setParams({}, { replace: true })}>매물 정보</button>
          <button disabled={remoteAuth && !remoteListings} aria-pressed={reviewing} onClick={() => setParams({ tab: 'reviews' }, { replace: true })}>
            실거주 후기 {remoteListings || remoteAuth ? '(' + (serverCount ?? item.reviewCount ?? '준비 중') + ')' : '(' + ((reviews[item.id]?.comments.length ?? 0) + Number(!!account.written[item.id])) + ')'}
          </button>
        </div>
        {reviewing ? <Reviews key={item.id + (remoteListings ? accountEmail : "")} onCount={setServerCount} id={item.id} own={item.userData?.owner === ownerId()} account={account} setAccount={setAccount} /> :
            <section className="info">
              {location.state?.created && !remoteAuth && !account.written[item.id] &&
                  <Link className="reward-link" to="?tab=reviews" replace>후기를 등록하면 +{reviewReward}P</Link>}
              {item.isMine && item.aiStatus === 'HIDDEN' &&
                  <p role="alert" style={{ background: '#fdecec', color: '#bd3227', padding: '10px 12px', borderRadius: 8, fontSize: 13 }}>
                    AI 검사에서 허위·광고 의심 내용이 발견되어 지도와 목록에서 숨겨졌어요. 설명에 전화번호, 선입금 요청, 실제와 다른 금액이 있는지 확인해주세요.
                  </p>}
              <span className="type">{item.type}</span>{item.warning && <Warning />}
              <h2>{item.title}</h2>
              <Price item={item} detail />
              <p>입주 가능일　{item.moveInImmediately || item.userData?.immediate ? '즉시 입주' : item.moveInDate || item.userData?.moveIn || '협의'}</p>
              {item.userData?.endDate && <p>종료일　{item.userData.endDate}</p>}
              <p><Icon name="pin" /> {campuses.find(c => c.id === item.campusId)?.name} 정문까지 도보 약 {item.minutes}분</p>
              <ListingMiniMap campus={campuses.find(c => c.id === item.campusId) ?? campuses[0]}
                              position={{ lat: item.lat, lng: item.lng }} approximate />
              <small>개인정보 보호를 위해 대략적인 위치만 표시해요.</small>
              <p>{item.tags.map(tag => <span className="tag" key={tag}>{tag}</span>)}</p>
              <p style={{ whiteSpace: 'pre-line' }}>{item.description}</p>
              {!remoteListings && <footer className="listing-author">
                <span className="author-avatar"><Icon name="user" /></span>
                <div>성신자취생<small>학교 메일 인증 완료</small></div>
              </footer>}
            </section>}
        {item.status === 'COMPLETED'
            ? <div className="contact-bar completed-bar"><small>거래 완료된 매물이에요</small>
              <button className="contact" disabled>작성자에게 연락하기</button></div>
            : item.isMine || item.userData?.owner === ownerId()
                ? <div className="contact-bar"><Link className="contact edit-link" to={'/listings/' + item.id + '/edit'}>수정하기</Link></div>
                : <ListingContact key={"contact-" + item.id} url={item.openChatUrl} />}
      </DetailFrame>
  )
}

function RemoteDetailRoute({ editing = false }: { editing?: boolean }) {
  const { listingId } = useParams()
  return listingId && <RemoteDetail key={listingId + (editing ? '/edit' : '')} id={listingId} editing={editing} />
}

function RemoteDetail({ id, editing }: { id: string; editing: boolean }) {
  const [items, setItems] = useState<Listing[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetchDetail(id, controller.signal).then(item => {
      if (!controller.signal.aborted) setItems(item ? [item] : [])
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [id])
  if (failed) return <DetailFrame><LoadError /></DetailFrame>
  if (!items) return <DetailFrame>
    <div className="detail-loading" role="status">
      <progress aria-label="매물 상세 로딩" />
      매물 상세를 불러오는 중이에요.
    </div>
  </DetailFrame>
  return editing ? <ListingCreate items={items} /> : <ListingDetail items={items} />
}

function LoadError() {
  return <section className="info"><p role="alert">매물을 불러올 수 없어요.
    {remoteListings ? ' 서버 연결과 API 설정을 확인해주세요.' : ' 브라우저 저장 공간을 확인해주세요.'}</p>
    <button onClick={() => window.location.reload()}>다시 시도</button> · <Link to="/">지도로 돌아가기</Link>
  </section>
}

function ListingRoutes() {
  const [filters, setFilters] = useState(defaultFilters)
  const [items, setItems] = useState<Listing[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    localListings().then(rows => {
      if (!controller.signal.aborted) setItems(rows)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [])
  if (failed) return <main><LoadError /></main>
  if (!items) return <p role="status">매물을 불러오는 중이에요.</p>
  function onSaved(item: Listing) {
    setItems(current => [item, ...(current ?? []).filter(other => other.id !== item.id)])
    setFilters(defaultFilters)
  }

  return <Routes>
    <Route path="/me" element={<MyPage items={items} />} />
    <Route path="/me/edit" element={<MyPage items={items} editing />} />
    <Route path="/" element={<MapPage listings={items} filters={filters} onApply={setFilters} />} />
    {!remoteListings && <>
      <Route path="/listings/new" element={<ListingCreate items={items} onSaved={onSaved} />} />
      <Route path="/listings/:listingId" element={<ListingDetail items={items} />} />
      <Route path="/listings/:listingId/edit" element={<ListingCreate items={items} onSaved={onSaved} />} />
    </>}
    <Route path="*" element={<Link to="/">지도로 돌아가기</Link>} />
  </Routes>
}

function RemoteCreateRoute() {
  return readSession() ? <ListingCreate /> : <Link to="/login">사진 업로드를 위해 로그인해주세요.</Link>
}

export default function App() {
  useEffect(() => {
    const checkExpiry = () => {
      if (remoteAuth && useAccount.getState().email && !readSession()) refreshAccount()
    }
    const timer = remoteAuth ? window.setInterval(checkExpiry, 1000) : undefined
    window.addEventListener('storage', refreshAccount)
    return () => { window.clearInterval(timer); window.removeEventListener('storage', refreshAccount) }
  }, [])
  return <BrowserRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/signup/complete" element={<SignupComplete />} />
      {remoteListings && <>
        <Route path="/listings/:listingId" element={<RemoteDetailRoute />} />
        <Route path="/listings/:listingId/edit" element={<RemoteDetailRoute editing />} />
      </>}
      {remoteListings && <Route path="/listings/new" element={<RemoteCreateRoute />} />}
      <Route path="*" element={<ListingRoutes />} />
    </Routes>
  </BrowserRouter>
}