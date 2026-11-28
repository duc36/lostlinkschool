/**
 * src/server/services/upload.ts — nhận ảnh người dùng gửi lên.
 *
 * Upload file là nơi tập trung nhiều vulnerability nhất trong một web app.
 * Bốn việc bắt buộc, làm theo đúng thứ tự này:
 *
 *   1. kiểm tra kích thước  — chặn người ta bơm 2 GB vào ổ đĩa
 *   2. kiểm tra **nội dung thật** của file, không tin phần mở rộng và cũng
 *      không tin `Content-Type` do trình duyệt khai
 *   3. tự đặt tên file mới — không bao giờ dùng tên người dùng gửi lên,
 *      vì "../../.env" là một cái tên hợp lệ với hệ điều hành
 *   4. **giải mã lại và ghi lại ảnh** bằng `sharp`. Bước này vừa lấy được
 *      kích thước thật, vừa loại bỏ mọi thứ lẫn trong file mà không phải pixel:
 *      metadata EXIF (chứa toạ độ GPS chỗ chụp), và cả payload giấu trong phần
 *      đuôi của một file JPEG hợp lệ.
 *
 * Hai driver: `local` ghi vào `public/uploads` (dùng khi học và khi chạy trên
 * máy mình), `blob` đẩy lên Vercel Blob (dùng khi deploy, vì filesystem của
 * Vercel là read-only và biến mất sau mỗi lần deploy).
 */

import 'server-only'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { rules } from '@/config/site'

export class UploadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UploadError'
  }
}

/**
 * Chữ ký nhận dạng định dạng ảnh (magic number) — vài byte đầu tiên của file.
 * Đây là thứ duy nhất đáng tin để biết một file thật sự là ảnh gì.
 */
const SIGNATURES: Array<{ ext: string; mime: string; test: (bytes: Uint8Array) => boolean }> = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    test: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47,
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) =>
      b[0] === 0x52 &&
      b[1] === 0x49 &&
      b[2] === 0x46 &&
      b[3] === 0x46 &&
      b[8] === 0x57 &&
      b[9] === 0x45 &&
      b[10] === 0x42 &&
      b[11] === 0x50,
  },
  {
    ext: 'gif',
    mime: 'image/gif',
    test: (b) => b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46,
  },
]

function detectImage(bytes: Uint8Array) {
  return SIGNATURES.find((sig) => sig.test(bytes)) ?? null
}

/** Cạnh dài nhất sau khi thu nhỏ. Ảnh điện thoại 4000px không giúp ai nhận ra đồ. */
const MAX_EDGE = 1600

export type UploadResult = {
  url: string
  size: number
  mime: string
  width: number
  height: number
  /** Ảnh 16px nhúng thẳng vào HTML, hiện mờ trong lúc ảnh thật đang tải. */
  blurDataUrl: string
}

/** Ghi một file ảnh, trả về URL công khai kèm kích thước và ảnh mờ. */
export async function saveImage(file: File): Promise<UploadResult> {
  if (file.size === 0) throw new UploadError('File rỗng.')
  if (file.size > rules.maxImageBytes) {
    throw new UploadError(
      `Ảnh nặng quá ${Math.round(rules.maxImageBytes / 1024 / 1024)} MB. Chụp lại ở chất lượng thấp hơn hoặc chọn ảnh khác.`,
    )
  }

  const raw = Buffer.from(await file.arrayBuffer())
  const signature = detectImage(raw.subarray(0, 16))
  if (!signature) {
    throw new UploadError('File này không phải ảnh JPG, PNG, WebP hay GIF.')
  }

  let processed: Buffer
  let width: number
  let height: number
  let blurDataUrl: string

  try {
    // `rotate()` không tham số nghĩa là: xoay theo thẻ EXIF Orientation rồi bỏ
    // thẻ đó đi. Không có nó, ảnh chụp dọc bằng iPhone sẽ nằm ngang.
    const pipeline = sharp(raw).rotate().resize({
      width: MAX_EDGE,
      height: MAX_EDGE,
      fit: 'inside',
      withoutEnlargement: true,
    })

    const output = await pipeline.webp({ quality: 82 }).toBuffer({ resolveWithObject: true })
    processed = output.data
    width = output.info.width
    height = output.info.height

    const tiny = await sharp(raw)
      .rotate()
      .resize(16, 16, { fit: 'inside' })
      .webp({ quality: 40 })
      .toBuffer()
    blurDataUrl = `data:image/webp;base64,${tiny.toString('base64')}`
  } catch {
    // File qua được bước kiểm magic number nhưng sharp không giải mã nổi —
    // gần như chắc chắn là file hỏng hoặc file cố tình dựng sai cấu trúc.
    throw new UploadError('Không đọc được ảnh này. Thử chụp lại hoặc chọn ảnh khác.')
  }

  const filename = `${new Date().toISOString().slice(0, 7)}-${randomUUID()}.webp`

  if (process.env.UPLOAD_DRIVER === 'blob') {
    const uploaded = await uploadToBlob(filename, processed, 'image/webp')
    return { ...uploaded, width, height, blurDataUrl }
  }

  const dir = path.join(process.cwd(), 'public', 'uploads')
  await mkdir(dir, { recursive: true })
  await writeFile(path.join(dir, filename), processed)

  return {
    url: `/uploads/${filename}`,
    size: processed.byteLength,
    mime: 'image/webp',
    width,
    height,
    blurDataUrl,
  }
}

/**
 * Đẩy lên Vercel Blob bằng REST API thay vì SDK.
 *
 * Lý do không cài `@vercel/blob`: một dependency nữa chỉ để gọi đúng một
 * endpoint HTTP. Đoạn dưới đây làm đúng việc đó và đọc được từ đầu đến cuối.
 */
async function uploadToBlob(
  filename: string,
  buffer: Buffer,
  mime: string,
): Promise<{ url: string; size: number; mime: string }> {
  const token = process.env.BLOB_READ_WRITE_TOKEN
  if (!token) throw new UploadError('Chưa cấu hình BLOB_READ_WRITE_TOKEN.')

  const response = await fetch(`https://blob.vercel-storage.com/${encodeURIComponent(filename)}`, {
    method: 'PUT',
    headers: {
      authorization: `Bearer ${token}`,
      'x-content-type': mime,
      'x-api-version': '7',
      'x-add-random-suffix': '0',
      'x-cache-control-max-age': '31536000',
    },
    body: new Uint8Array(buffer),
  })

  if (!response.ok) {
    throw new UploadError(`Không tải được ảnh lên (HTTP ${response.status}).`)
  }

  const data = (await response.json()) as { url: string }
  return { url: data.url, size: buffer.byteLength, mime }
}

/** Nhận nhiều file cùng lúc, bỏ qua ô trống của form. */
export async function saveImages(files: File[]): Promise<UploadResult[]> {
  const real = files.filter((f) => f && f.size > 0).slice(0, rules.maxImagesPerItem)
  const results: UploadResult[] = []
  for (const file of real) {
    results.push(await saveImage(file))
  }
  return results
}
