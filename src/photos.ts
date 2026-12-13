import { newId } from './model'

const storeName = 'thumbnails'
let connection: Promise<IDBDatabase> | undefined

function openPhotos() {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('gift-manager.photos', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(storeName)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        db.onversionchange = () => { db.close(); connection = undefined }
        resolve(db)
      }
    }).catch(error => { connection = undefined; throw error })
  }
  return connection
}

async function transaction<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openPhotos()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode)
    const request = operation(tx.objectStore(storeName))
    tx.oncomplete = () => resolve(request.result)
    tx.onabort = () => reject(tx.error ?? new Error('Не удалось завершить операцию с фото'))
  })
}

export const readPhoto = (id: string): Promise<Blob | undefined> =>
  transaction('readonly', store => store.get(id))

export async function savePhoto(blob: Blob) {
  const id = newId()
  await transaction('readwrite', store => store.add(blob, id))
  return id
}

export const deletePhoto = (id: string) => transaction('readwrite', store => store.delete(id))
