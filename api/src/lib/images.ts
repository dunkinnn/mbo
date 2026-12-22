import { bodyLimit } from 'hono/body-limit'
import { MAX_IMAGE_BYTES, MAX_IMAGE_MB } from '../../../shared/image.ts'
import { randomHex } from './password.ts'

const TOO_BIG = `Choose a picture smaller than ${MAX_IMAGE_MB} MB.`

// Leaves a little room for the other fields sent with the file.
export const limitUpload = bodyLimit({
  maxSize: MAX_IMAGE_BYTES + 10_000,
  onError: (c) => c.json({ error: TOO_BIG }, 413),
})

// Reads the first bytes, because the name and type sent by a browser can be faked.
const imageType = (bytes: Uint8Array) => {
  const text = String.fromCharCode(...bytes.subarray(0, 12))
  if (text.startsWith('\xff\xd8\xff')) return 'image/jpeg'
  if (text.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png'
  if (text.startsWith('RIFF') && text.endsWith('WEBP')) return 'image/webp'
  return null
}

// Saves a picture under a random name, and returns its key or a message.
export const saveImage = async (
  files: R2Bucket,
  folder: 'receipts' | 'photos',
  file: unknown,
): Promise<{ key: string | null } | { error: string }> => {
  if (!(file instanceof File) || !file.size) return { key: null }
  if (file.size > MAX_IMAGE_BYTES) return { error: TOO_BIG }

  const bytes = await file.arrayBuffer()
  const contentType = imageType(new Uint8Array(bytes))
  if (!contentType) return { error: 'Choose a JPG, PNG or WebP picture.' }

  const key = `${folder}/${randomHex(16)}`
  await files.put(key, bytes, { httpMetadata: { contentType } })
  return { key }
}

export const sendImage = async (files: R2Bucket, key: string | null | undefined, cache: string) => {
  const file = key ? await files.get(key) : null
  if (!file) return Response.json({ error: 'There is no picture here.' }, { status: 404 })
  return new Response(file.body, {
    headers: {
      'Content-Type': file.httpMetadata?.contentType ?? 'application/octet-stream',
      'Cache-Control': cache,
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
