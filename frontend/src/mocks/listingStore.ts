import { typeCode } from '../listingTypes'
import { activeEmail } from './auth'
import type { Listing } from './listings'

export const ownerId = () => activeEmail() || 'mock-guest'

// 사진과 폼을 같은 트랜잭션에 저장하고 완료된 뒤에만 화면에 반영한다.
function transaction<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open('daebang-listings', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('listings', { keyPath: 'id' })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('listings', mode)
        const request = run(tx.objectStore('listings'))
        tx.oncomplete = () => resolve(request.result)
        tx.onabort = () => reject(tx.error)
      } catch (error) {
        reject(error)
      } finally {
        db.close()
      }
    }
  })
}

export const loadListings = (): Promise<Listing[]> => transaction('readonly', store => store.getAll())
export const saveListing = (item: Listing) => transaction('readwrite', store => store.put({ ...item, type: typeCode(item.type) }))

export function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}
