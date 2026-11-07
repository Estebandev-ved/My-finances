import { db } from './db'

const MAX_SIDE = 1280

/** Reduce la foto (lado máximo 1280 px, JPEG) para que no llene el teléfono. */
export async function compressImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', 0.75))
}

export const savePhoto = (txId: number, blob: Blob) => db.receipts.put({ txId, blob })
export const removePhoto = (txId: number) => db.receipts.delete(txId)
export const loadPhoto = async (txId: number) => (await db.receipts.get(txId))?.blob
