import { mkdir, unlink, writeFile } from 'fs/promises'
import path from 'path'
import crypto from 'crypto'

export const PRIVATE_UPLOAD_DIR = process.env.PRIVATE_UPLOAD_DIR
  ? path.resolve(process.env.PRIVATE_UPLOAD_DIR)
  : path.join(process.cwd(), 'private-uploads')
export type PrivateUploadKind = 'payment' | 'chat' | 'reference' | 'gallery'
/** Package photos are public catalog images, served by their own route. */
export type UploadKind = PrivateUploadKind | 'package'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_BYTES = 5 * 1024 * 1024
const SAFE_FILENAME = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/

export interface SavedUpload {
  url: string
  bytes: number
  type: string
}

export function isPrivateUploadKind(value: string): value is PrivateUploadKind {
  return value === 'payment' || value === 'chat' || value === 'reference' || value === 'gallery'
}

export function privateUploadUrl(kind: UploadKind, filename: string) {
  return `/api/files/${kind}/${filename}`
}

export function privateUploadPath(kind: UploadKind, filename: string) {
  if (!SAFE_FILENAME.test(filename) || filename.includes('..')) throw new Error('Invalid private filename')
  const directory = path.resolve(PRIVATE_UPLOAD_DIR, kind)
  const resolved = path.resolve(directory, filename)
  if (path.dirname(resolved) !== directory) throw new Error('Invalid private file path')
  return resolved
}

export async function saveUpload(file: File, prefix: UploadKind = 'reference'): Promise<SavedUpload> {
  if (!file || typeof file === 'string') throw new Error('A file is required')
  if (prefix === 'package' && !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error('Package photos must be JPG, PNG, or WEBP images')
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, WEBP, or GIF images are allowed')
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error('Images must be 5 MB or smaller')
  }

  const ext = file.type === 'image/jpeg' ? 'jpg' : file.type.split('/')[1]
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`
  const destination = privateUploadPath(prefix, filename)
  await mkdir(path.dirname(destination), { recursive: true })
  const buffer = Buffer.from(await file.arrayBuffer())
  await writeFile(destination, buffer, { flag: 'wx' })

  return {
    url: privateUploadUrl(prefix, filename),
    bytes: file.size,
    type: file.type,
  }
}

export async function saveUploads(files: File[], prefix: UploadKind = 'reference'): Promise<SavedUpload[]> {
  const results: SavedUpload[] = []
  for (const file of files) {
    if (file && file.size > 0) results.push(await saveUpload(file, prefix))
  }
  return results
}

/** Remove only files previously returned by saveUpload; cleanup never masks the original error. */
export async function removeUploads(files: SavedUpload[]): Promise<void> {
  await Promise.all(files.map(async (file) => {
    const match = /^\/api\/files\/([^/]+)\/([^/]+)$/.exec(file.url)
    if (!match || (match[1] !== 'package' && !isPrivateUploadKind(match[1]))) return
    try {
      await unlink(privateUploadPath(match[1], match[2]))
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        console.error('Failed to remove abandoned upload:', error)
      }
    }
  }))
}
