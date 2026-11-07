import { doc, getDoc, serverTimestamp, type Firestore, type Transaction } from 'firebase/firestore'

/**
 * Cómo se guarda la copia de seguridad en la nube. Un documento de Firestore admite ~1 MB, así que si el texto no
 * cabe se reparte en pedazos (`part_0`, `part_1`…) que se publican en la MISMA transacción que el documento principal
 * (`latest`): otro dispositivo nunca ve una copia a medias. Vive aparte de cloud.ts para poder probarlo con el emulador.
 */

/** Tamaño de cada pedazo, en caracteres (en el peor caso 3 bytes por carácter: 900 KB) */
export const PART_SIZE = 300_000
export const MAX_PARTS = 8
export const MAX_BACKUP_BYTES = PART_SIZE * MAX_PARTS

export interface BackupHead {
  json?: string
  /** Cuántos pedazos tiene la copia cuando no cabe en un solo documento */
  parts?: number
  rev?: number
  deviceId?: string
}

export const headRef = (fs: Firestore, uid: string) => doc(fs, 'users', uid, 'backup', 'latest')
export const partRef = (fs: Firestore, uid: string, i: number) => doc(fs, 'users', uid, 'backup', `part_${i}`)

/** Arma el texto completo de la copia: viene dentro del documento principal o repartido en pedazos. */
export async function readBackupJson(fs: Firestore, uid: string, head: BackupHead): Promise<string | undefined> {
  if (head.json) return head.json
  if (!head.parts) return undefined
  const snaps = await Promise.all(Array.from({ length: head.parts }, (_, i) => getDoc(partRef(fs, uid, i))))
  if (snaps.some((s) => !s.exists())) throw new Error('La copia en la nube está incompleta.')
  return snaps.map((s) => s.data()!.json as string).join('')
}

/** Escribe la copia dentro de una transacción: el documento principal y sus pedazos se publican juntos. */
export function writeBackupDoc(fs: Firestore, tx: Transaction, uid: string, json: string, rev: number, prevParts: number, deviceId: string) {
  const base = { bytes: json.length, updatedAt: serverTimestamp(), rev, deviceId }
  let parts = 0
  if (json.length <= PART_SIZE) {
    tx.set(headRef(fs, uid), { ...base, json })
  } else {
    parts = Math.ceil(json.length / PART_SIZE)
    if (parts > MAX_PARTS) throw new Error('Tus datos son demasiado grandes para la nube.')
    for (let i = 0; i < parts; i++) tx.set(partRef(fs, uid, i), { json: json.slice(i * PART_SIZE, (i + 1) * PART_SIZE) })
    tx.set(headRef(fs, uid), { ...base, parts })
  }
  for (let i = parts; i < prevParts; i++) tx.delete(partRef(fs, uid, i))
}
