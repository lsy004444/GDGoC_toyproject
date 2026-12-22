import { CampusPicker } from './Shared'
import AddressSearch, { type Address } from './AddressSearch'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { types } from './filters'
import { createListing, remoteListings, updateListing } from './api/listings'
import { campusCode } from './api/session'
import { typeCode, typeLabels } from './listingTypes'
import { requestListingDraft, validMemo, type DraftResponse } from './api/ai'
import { isAxiosError } from 'axios'
import { uploadImage } from './api/images'
import { ownerId, readPhoto, saveListing } from './mocks/listingStore'
import { campuses, type Listing } from './mocks/listings'
import { exampleMemo, mockDraft, tagOptions, type DraftFields } from './mocks/listingDraft'
import './ListingCreate.css'

const empty: DraftFields = { title: '', deposit: '', rent: '', moveIn: '', description: '' }
const actions = {
  idle: 'AI로 채우기', loading: 'AI가 정보를 채우는 중이에요…',
  success: 'AI로 다시 채우기', error: '다시 시도하기',
}

type Props = { items?: Listing[]; onSaved?: (item: Listing) => void }
type Photo = { preview: string; file?: File; url?: string }
type FormDraft = { fields: Partial<DraftFields>; type?: string; tags: string[]; month?: string }

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function toFormDraft(data: DraftResponse): FormDraft {
  const fields: Partial<DraftFields> = {}
  if (data.title?.trim()) fields.title = data.title.trim()
  if (data.description?.trim()) fields.description = data.description.trim()
  if (data.deposit != null) fields.deposit = String(data.deposit)
  if (data.rent != null) fields.rent = String(data.rent)
  const date = data.availableFrom?.trim() ?? ''
  if (validDate(date)) fields.moveIn = date
  return {
    fields,
    type: data.type ? typeLabels[typeCode(data.type)] : undefined,
    tags: data.tags?.map(tag => tag.trim()).filter(Boolean) ?? [],
    month: /^\d{4}-(0[1-9]|1[0-2])$/.test(date) ? date : '',
  }
}

export default function ListingCreate(props: Props) {
  const { listingId } = useParams()
  const item = props.items?.find(row => row.id === listingId)
  if (listingId && (remoteListings ? !item?.isMine || item.status === 'COMPLETED' : item?.userData?.owner !== ownerId())) {
    return <main className="info">수정할 수 없는 매물이에요. <Link to="/">지도로 돌아가기</Link></main>
  }
  return <ListingForm key={listingId ?? 'new'} {...props} item={item} />
}

function ListingForm({ items, onSaved, item }: Props & { item?: Listing }) {
  const data = item?.userData
  const editingRemote = remoteListings && !!item
  const navigate = useNavigate()
  const [photos, setPhotos] = useState<Photo[]>(() =>
    (data?.photos ?? item?.images ?? []).map(url => ({ preview: url, url })))
  const upload = useRef<AbortController | null>(null)
  const pending = photos.filter(photo => !photo.url)
  const [reading, setReading] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [saving, setSaving] = useState(false)
  const submitting = useRef(false)
  const [saveError, setSaveError] = useState('')
  const validation = useRef<HTMLDialogElement>(null)
  const errorsRef = useRef<HTMLDivElement>(null)
  const [searching, setSearching] = useState(false)
  const [location, setLocation] = useState<Address | null>(!editingRemote && item && data?.address
    ? { address: data.address, lat: item.lat, lng: item.lng } : null)
  const [endDate, setEndDate] = useState(data?.endDate ?? '')
  const [link, setLink] = useState(item?.openChatUrl ?? '')

  async function sendPhotos(batch: Photo[]) {
    const controller = new AbortController()
    upload.current = controller
    setReading(true)
    try {
      for (const photo of batch) {
        if (!photo.file || photo.url) continue
        const url = await uploadImage(photo.file, controller.signal)
        setPhotos(current => current.map(p => p === photo ? { preview: p.preview, url } : p))
      }
    } catch {
      // 성공한 사진은 URL을 유지하고 나머지 원본만 다시 전송한다.
      if (!controller.signal.aborted) setPhotoError('사진 업로드가 중단됐어요. 로그인과 연결 상태를 확인해주세요.')
    } finally {
      upload.current = null
      setReading(false)
    }
  }

  async function addPhotos(input: HTMLInputElement) {
    const files = Array.from(input.files ?? [])
    input.value = ''
    if (files.length + photos.length > 10) return setPhotoError('사진은 최대 10장까지 추가할 수 있어요.')
    if (files.some(file => !file.type.startsWith('image/'))) return setPhotoError('이미지 파일을 선택해주세요.')
    if (remoteListings && files.some(file => !/\.jpe?g$|\.png$/i.test(file.name) || !file.size || file.size >= 10 * 1024 * 1024)) {
      return setPhotoError('10MB 미만의 비어 있지 않은 JPG, JPEG, PNG 사진을 선택해주세요.')
    }
    setReading(true)
    setPhotoError('')
    try {
      const added = await Promise.all(files.map(async file => {
        const preview = await readPhoto(file)
        return remoteListings ? { preview, file } : { preview, url: preview }
      }))
      setPhotos(current => [...current, ...added])
      if (remoteListings && !pending.length) await sendPhotos(added)
    } catch {
      setPhotoError('사진을 읽지 못했어요. 다시 선택해주세요.')
    } finally {
      setReading(false)
    }
  }
  const [params] = useSearchParams()
  const initial = campuses.find(c => c.id === (item?.campusId ?? params.get('campus'))) ?? campuses[0]
  const [campus, setCampus] = useState(initial)
  const [memo, setMemo] = useState(data?.memo ?? '')
  const [status, setStatus] = useState<keyof typeof actions>('idle')
  const [fields, setFields] = useState(item ? {
    title: item.title, deposit: String(item.deposit), rent: String(item.rent),
    moveIn: data?.moveIn ?? item.moveInDate ?? '', description: item.description,
  } : empty)
  const [generated, setGenerated] = useState<Partial<DraftFields>>({})
  const [type, setType] = useState(item?.type ?? types[0])
  const [tags, setTags] = useState<string[]>(item?.tags ?? [])
  const [custom, setCustom] = useState('')
  const [immediate, setImmediate] = useState(data?.immediate ?? item?.moveInImmediately ?? false)
  const edited = useRef(new Set<string>())
  const timer = useRef<number | undefined>(undefined)
  const draftRequest = useRef<AbortController | null>(null)
  const [suggestedMonth, setSuggestedMonth] = useState('')
  const invalidMemo = !validMemo(memo)
  const busy = status === 'loading'

  useEffect(() => {
    window.scrollTo(0, 0)
    return () => {
      window.clearTimeout(timer.current)
        draftRequest.current?.abort()
      upload.current?.abort()
    }
  }, [])

  async function generate() {
    if (busy || invalidMemo || draftRequest.current || submitting.current) return
    const controller = new AbortController()
    draftRequest.current = controller
    setStatus('loading')
    try {
      if (!remoteListings) {
        await new Promise<void>(resolve => { timer.current = window.setTimeout(resolve, 1200) })
      }
      const draft: FormDraft | null = remoteListings
        ? toFormDraft(await requestListingDraft(memo, controller.signal))
        : mockDraft(memo)
      if (controller.signal.aborted) return
      if (!draft) throw new Error('초안 생성 실패')
      // 응답 시점에 확인해야 요청 도중 수정한 값도 보존된다.
      const next = { ...draft.fields }
      for (const key of Object.keys(empty) as (keyof DraftFields)[]) {
        if (edited.current.has(key) || !next[key]?.trim()) delete next[key]
      }
      setFields(current => ({ ...current, ...next }))
      setGenerated(current => ({ ...current, ...next }))
      if (draft.tags.length && !edited.current.has('tags')) setTags(draft.tags)
      if (draft.type && !edited.current.has('type')) setType(draft.type)
      setSuggestedMonth(draft.month ?? '')
      setStatus('success')
    } catch {
      if (!controller.signal.aborted) setStatus('error')
    } finally {
      draftRequest.current = null
    }
  }

  function field(key: keyof DraftFields, label: string, placeholder = '') {
    const input = {
      name: key, value: fields[key], placeholder, 'aria-label': label,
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

  const shortTerm = type.startsWith('단기')
  const validAmount = (value: string) => /^\d+$/.test(value) && Number.isSafeInteger(+value) &&
    (!remoteListings || +value <= 2147483647)
  const moveIn = fields.moveIn.trim()
  const incompleteDate = remoteListings && !immediate && !validDate(moveIn)
  const errors: { target: string; message: string }[] = []
  function issue(target: string, message: string) {
    errors.push({ target, message })
  }

  if (photos.length < 3 || photos.length > 10) issue('.photo-strip input, .photo-strip button', '사진을 3~10장 추가해주세요.')
  if (pending.length) issue('.retry-images', '남은 사진을 업로드해주세요.')
  if (!fields.title.trim()) issue('[name=title]', '제목을 입력해주세요.')
  if (remoteListings && fields.title.trim().length > 50) issue('[name=title]', '제목은 50자까지 입력해주세요.')
  if (!validAmount(fields.deposit)) issue('[name=deposit]', '보증금을 0 이상의 정수로 입력해주세요.')
  if (!validAmount(fields.rent) || (!remoteListings && +fields.rent === 0)) {
    issue('[name=rent]', remoteListings ? '월세를 0 이상의 정수로 입력해주세요.' : '월세를 1 이상의 정수로 입력해주세요.')
  }
  if (incompleteDate) issue('[name=moveIn]', '입주 가능일을 YYYY-MM-DD 형식의 유효한 날짜로 입력하거나 즉시 입주를 선택해주세요.')
  if (!remoteListings && !immediate && !moveIn) issue('[name=moveIn]', '입주 가능일을 입력하거나 즉시 입주를 선택해주세요.')
  if (!remoteListings && shortTerm && !endDate) issue('[type=date]', '단기 매물의 종료일을 입력해주세요.')
  if (!editingRemote && !location) issue('.address-row button', '주소 검색에서 매물 주소를 선택해주세요.')
  if (remoteListings && tags.length > 10) issue('.add-tag input', '태그는 10개까지 선택해주세요.')
  if (!remoteListings && !fields.description.trim()) issue('[name=description]', '설명을 입력해주세요.')
  if (!(remoteListings ? /^https:\/\/open\.kakao\.com\/\S+$/ : /^https:\/\/open\.kakao\.com\/o\/[a-zA-Z0-9_-]+\/?$/)
      .test(link.trim())) {
    issue('[type=url]', '오픈채팅 링크 형식이 아니에요.')
  }

  function goToError() {
    const dialog = validation.current
    dialog?.close()
    const field = dialog?.closest('main')?.querySelector<HTMLElement>(errors[0].target)
    field?.focus({ preventScroll: true })
    field?.scrollIntoView({ block: 'center', inline: 'nearest' })
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (busy || reading || submitting.current) return
    setSaveError('')
    if (errors.length) {
      validation.current?.showModal()
      return
    }
    submitting.current = true
    setSaving(true)
    try {
      const images = photos.flatMap(photo => photo.url ? [photo.url] : [])
      if (remoteListings) {
        const values = {
          title: fields.title.trim(), type: typeCode(type), deposit: +fields.deposit, rent: +fields.rent,
          moveInDate: immediate ? null : moveIn, moveInImmediately: immediate,
          images, tags, description: fields.description.trim(), contactLink: link.trim(),
        }
        const id = item ? await updateListing(item, values, location) : await createListing({
          ...values, ...location!, campus: campusCode[campus.id],
        })
        navigate('/listings/' + id, { replace: true, state: { created: !item } })
        return
      }
      if (!items || !onSaved || !location) throw new Error('저장 설정을 확인해주세요.')
      const saved: Listing = {
        id: item?.id ?? crypto.randomUUID(), postedAt: item?.postedAt ?? new Date().toISOString(),
        campusId: campus.id, type, title: fields.title.trim(), description: fields.description.trim(),
        deposit: +fields.deposit, rent: +fields.rent, tags, openChatUrl: link.trim(),
        photo: images[0], warning: item?.warning ?? false, minutes: 7,
        status: item?.status ?? 'ACTIVE', aiStatus: item?.aiStatus ?? 'OK',
        moveInImmediately: immediate,
        moveInDate: !immediate && /^\d{4}-\d{2}-\d{2}$/.test(fields.moveIn.trim()) ? fields.moveIn.trim() : null,
        lat: location.lat, lng: location.lng,
        x: Math.max(15, Math.min(85, 50 + (location.lng - campus.lng) * 14000)),
        y: Math.max(15, Math.min(85, 50 - (location.lat - campus.lat) * 20000)),
        userData: {
          owner: ownerId(), address: location.address, photos: images, memo, immediate,
          moveIn: fields.moveIn.trim(), endDate: shortTerm ? endDate : '',
        },
      }
      await saveListing(saved)
      onSaved(saved)
      navigate('/listings/' + saved.id, { replace: true, state: { created: !item } })
    } catch (error) {
      submitting.current = false
      setSaving(false)
      const message = isAxiosError(error) && error.response?.data?.message
      setSaveError(!remoteListings ? '저장하지 못했어요. 브라우저 저장 공간을 확인하고 다시 시도해주세요.'
        : typeof message === 'string' && message ? message
          : '저장 결과를 확인하지 못했어요. 내 매물에서 확인한 뒤 다시 시도해주세요.')
      errorsRef.current?.focus()
    }
  }

  function addTag() {
    if (!custom.trim()) return
    edited.current.add('tags')
    setTags([...new Set([...tags, custom.trim()])])
    setCustom('')
  }

  return <main className="create-page">
    <header><Link aria-label="뒤로 가기" to={item ? "/listings/" + item.id : initial.id === 'sujeong' ? '/' : '/?campus=woonjeong'}>
      <img src="/figma/back.svg" alt="" /></Link><h1>{item ? "매물 수정" : "매물 등록"}</h1></header>
    <form noValidate onSubmit={submit}>
      <section className="draft-box">
        <h2>✧ AI로 작성하기</h2>
        <p role={status === 'error' || (invalidMemo && memo.length > 0) ? 'alert' : 'status'}>
          {invalidMemo && memo.length > 0 ? '앞뒤 공백을 제외하고 메모를 2~1,000자로 입력해주세요.'
            : status === 'error' ? '초안을 만들지 못했어요. 입력한 내용은 그대로예요. 직접 작성하거나 다시 시도해주세요.'
            : status === 'success' ? 'AI가 채운 항목은 보라색으로 표시돼요. 확인 후 수정해주세요.'
            : '메모를 적으면 매물 정보를 채워드려요.'}
        </p>
        <textarea aria-label="매물 메모" placeholder={exampleMemo} value={memo} readOnly={busy}
          onChange={e => setMemo(e.target.value)} />
        <button type="button" disabled={busy || invalidMemo || saving} aria-busy={busy} onClick={generate}>{actions[status]}</button>
      </section>
      <div>사진 ({photos.length}/10) · 최소 3장
        <div className="photo-strip">
          {photos.length < 10 && <label><img src="/figma/photo-add.svg" alt="" />사진 추가
            <input type="file" accept={remoteListings ? '.jpg,.jpeg,.png' : 'image/*'} multiple disabled={reading} onChange={e => addPhotos(e.target)} />
          </label>}
          {photos.map(({ preview }, i) => <button key={i} type="button" disabled={reading} aria-label={i + 1 + '번째 사진 삭제'}
            onClick={() => { setPhotos(photos.filter((_, j) => j !== i)); setPhotoError('') }}>
            <img src={preview} alt="" /><span>×</span>
          </button>)}
        </div>
        {remoteListings && <>
          {photos.map(({ url }, i) => url && <input key={i} type="hidden" name="images" value={url} />)}
          <small role="status">{reading ? '사진 업로드 중…' : photos.length
            ? `업로드 완료 ${photos.length - pending.length}/${photos.length}장` : '사진 선택 시 서버에 업로드돼요. JPG·PNG, 장당 10MB 미만'}
            {!reading && photos.length < 3 && ' · 3장 이상 필요해요.'}</small>
          {!reading && pending.length > 0 && <button type="button" className="retry-images"
            onClick={() => { setPhotoError(''); void sendPhotos(pending) }}>남은 사진 {pending.length}장 다시 업로드</button>}
        </>}
        {photoError && <small role="alert">{photoError}</small>}
      </div>
      {field('title', '제목', '매물을 한 줄로 소개해주세요')}
      <div>유형<div className="choices">{types.map(option =>
        <button type="button" key={option} aria-pressed={type === option}
          onClick={() => { edited.current.add('type'); setType(option) }}>{option}</button>)}</div></div>
      <div className="create-pair">{field('deposit', '보증금 (만원)')}{field('rent', '월세 (만원)')}</div>
      <div>{field('moveIn', '입주 가능일', remoteListings ? 'YYYY-MM-DD' : '연도와 월을 확인해 입력해주세요')}
        {remoteListings && !immediate && <small role={moveIn && incompleteDate ? 'alert' : undefined}>
          {suggestedMonth && !moveIn && `AI가 제안한 입주 월은 ${suggestedMonth}입니다. `}
          입주 가능일은 일자까지 입력해주세요. 예시 2027-03-15 (YYYY-MM-DD)
        </small>}
        <label className="immediate"><input type="checkbox" checked={immediate} onChange={e => {
          edited.current.add('moveIn')
          setImmediate(e.target.checked)
        }} />즉시 입주</label>
        {!remoteListings && <label>종료일 (단기 매물만)<input type="date" disabled={!shortTerm} value={endDate} onChange={e => setEndDate(e.target.value)} /></label>}
      </div>

      <div>
        <div>주소</div>
        <div className="address-row">
          <div className="selected-address" title={location?.address} aria-live="polite">{location?.address ?? (editingRemote ? '변경하지 않으면 기존 주소와 위치를 유지해요.' : '주소를 검색해주세요.')}</div>
          <button type="button" aria-haspopup="dialog" disabled={saving}
            onClick={() => setSearching(true)}>{location || editingRemote ? '주소 재검색' : '주소 검색'}</button>
        </div>
        <small>동·호수는 입력하지 않아요.<br />상세 주소는 공개되지 않아요.</small>
      </div>
      {editingRemote ? <div>기준 캠퍼스 · {campus.name}</div> : <div>기준 캠퍼스
        <CampusPicker value={campus.id} select={setCampus} />
        <div className="sample-map">
          {campus.id === 'sujeong' && <div className="sample-lines">
            <img src="/figma/create-map-line.svg" alt="" /><img src="/figma/create-map-path.svg" alt="" />
          </div>}
          <b><img src="/figma/pin.svg" alt="" /> 매물 위치</b>
          <b><img src="/figma/pin.svg" alt="" /> {campus.name} 정문</b>
        </div>
      </div>}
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
      <div><label>연락 링크 (필수)<input type="url" value={link} onChange={e => setLink(e.target.value)} placeholder="https://open.kakao.com/o/..." /></label>
        <small>전화번호 대신 1:1 오픈채팅 링크를 권장해요. 거래가 끝나면 오픈채팅방을 닫아주세요.</small>
        <details><summary>오픈채팅 만드는 방법</summary>카카오톡에서 1:1 오픈채팅방을 만들고 공유 링크를 복사해 붙여 넣어주세요.</details>
      </div>
      <div ref={errorsRef} tabIndex={-1} className="save-errors" role="alert">
        {saveError}
      </div>
      <div className="contact-bar"><button className="contact" disabled={busy || reading || saving || pending.length > 0}>
        {saving ? '저장 중…' : item ? '수정 완료' : '등록하기'}</button></div>
    </form>
    <dialog className="listing-validation" ref={validation} aria-labelledby="validation-heading">
      <h2 id="validation-heading">{item ? '수정' : '등록'} 전에 확인해 주세요</h2>
      <ul key={errors[0]?.target} tabIndex={0}>
        {errors.map(({ message }) => <li key={message}>{message}</li>)}
      </ul>
      <button type="button" className="primary" onClick={goToError}>확인</button>
    </dialog>
    {searching && <AddressSearch select={setLocation} close={() => setSearching(false)} />}
  </main>
}
