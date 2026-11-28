/**
 * prisma/seed-images.ts — sinh ảnh minh hoạ cho dữ liệu mẫu.
 *
 * Dữ liệu seed cần ảnh, nhưng ta không có ảnh thật của học sinh và cũng không
 * nên dùng ảnh lấy trên mạng. Giải pháp: vẽ ảnh bằng chính code.
 *
 * Cách làm: dựng một chuỗi SVG (gradient + hình khối + chữ), rồi đưa cho
 * `sharp` chuyển thành PNG. Kết quả là ảnh thật, đúng kích thước, có thể đi
 * qua `next/image` như mọi ảnh khác — khác hẳn với việc nhúng SVG trực tiếp,
 * thứ buộc phải bật `dangerouslyAllowSVG` và mở ra một lỗ bảo mật.
 *
 * File này chỉ chạy khi seed. Nó không nằm trong đường đi của request nào.
 */

import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const OUT_DIR = path.join(process.cwd(), 'public', 'uploads', 'seed')

/** Bảng màu theo loại đồ, để ảnh của mỗi nhóm nhìn ra được ngay. */
const PALETTE: Record<string, [string, string, string]> = {
  CALCULATOR: ['#0f172a', '#1e3a8a', '#38bdf8'],
  ELECTRONICS: ['#1e1b4b', '#4c1d95', '#a78bfa'],
  STATIONERY: ['#1c1917', '#78350f', '#fbbf24'],
  BOOK: ['#1c1917', '#7c2d12', '#fb923c'],
  CLOTHING: ['#1f1315', '#881337', '#fb7185'],
  BOTTLE: ['#082f49', '#0e7490', '#22d3ee'],
  BAG: ['#052e16', '#166534', '#4ade80'],
  KEY: ['#1c1917', '#854d0e', '#facc15'],
  CARD_ID: ['#1f1315', '#991b1b', '#f87171'],
  WALLET: ['#1f1315', '#9f1239', '#fb7185'],
  JEWELRY: ['#2e1065', '#86198f', '#e879f9'],
  SPORTS: ['#14200a', '#3f6212', '#a3e635'],
  UMBRELLA: ['#1e1b4b', '#3730a3', '#818cf8'],
  OTHER: ['#0f172a', '#334155', '#94a3b8'],
}

/** Ký hiệu ngắn vẽ giữa ảnh — hai chữ cái, đọc được ở cỡ thumbnail. */
const GLYPH: Record<string, string> = {
  CALCULATOR: 'FX',
  ELECTRONICS: 'EL',
  STATIONERY: 'ST',
  BOOK: 'BK',
  CLOTHING: 'CL',
  BOTTLE: 'BT',
  BAG: 'BG',
  KEY: 'KY',
  CARD_ID: 'ID',
  WALLET: 'WL',
  JEWELRY: 'JW',
  SPORTS: 'SP',
  UMBRELLA: 'UM',
  OTHER: 'OT',
}

/**
 * Sinh số giả ngẫu nhiên có hạt giống.
 *
 * Vì sao không dùng `Math.random()`: seed chạy lại nhiều lần, và ta muốn cùng
 * một tin luôn cho cùng một ảnh. Nếu ảnh đổi mỗi lần seed thì mọi ảnh chụp
 * màn hình trong tài liệu sẽ lệch với thực tế sau lần seed kế tiếp.
 */
function seededRandom(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

function buildSvg(category: string, label: string, seed: string) {
  const [dark, mid, accent] = PALETTE[category] ?? PALETTE.OTHER!
  const random = seededRandom(seed)
  const width = 1200
  const height = 900

  const blobs = Array.from({ length: 5 }, (_, i) => {
    const cx = random() * width
    const cy = random() * height
    const r = 140 + random() * 260
    const opacity = 0.16 + random() * 0.22
    return `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${r.toFixed(0)}" fill="${
      i % 2 === 0 ? accent : mid
    }" opacity="${opacity.toFixed(2)}" />`
  }).join('')

  const gridLines = Array.from({ length: 24 }, (_, i) => {
    const x = (i * width) / 24
    const y = (i * height) / 18
    return `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="${accent}" stroke-opacity="0.06" stroke-width="1"/><line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="${accent}" stroke-opacity="0.06" stroke-width="1"/>`
  }).join('')

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${dark}"/>
      <stop offset="60%" stop-color="${mid}"/>
      <stop offset="100%" stop-color="${dark}"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="70"/></filter>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)"/>
  <g filter="url(#soft)">${blobs}</g>
  ${gridLines}
  <circle cx="${width / 2}" cy="${height / 2}" r="200" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
  <circle cx="${width / 2}" cy="${height / 2}" r="252" fill="none" stroke="${accent}" stroke-opacity="0.16" stroke-width="1"/>
  <text x="${width / 2}" y="${height / 2 + 44}" text-anchor="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="150" font-weight="700"
        fill="${accent}" fill-opacity="0.9" letter-spacing="8">${GLYPH[category] ?? 'OT'}</text>
  <text x="${width / 2}" y="${height - 74}" text-anchor="middle"
        font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="500"
        fill="#ffffff" fill-opacity="0.62">${escapeXml(label)}</text>
</svg>`
}

function escapeXml(input: string) {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .slice(0, 60)
}

export type GeneratedImage = { url: string; width: number; height: number; blurDataUrl: string }

/**
 * Vẽ một ảnh minh hoạ và ghi ra `public/uploads/seed/`.
 * Trả về cả `blurDataUrl` — ảnh 12px dùng làm nền mờ trong lúc ảnh thật đang tải.
 */
export async function generateSeedImage(
  publicId: string,
  category: string,
  label: string,
): Promise<GeneratedImage> {
  await mkdir(OUT_DIR, { recursive: true })

  const svg = buildSvg(category, label, publicId)
  const buffer = Buffer.from(svg)

  const png = await sharp(buffer).png({ quality: 82, compressionLevel: 9 }).toBuffer()
  const filename = `${publicId.toLowerCase()}.png`
  await writeFile(path.join(OUT_DIR, filename), png)

  const tiny = await sharp(buffer).resize(14, 11).webp({ quality: 40 }).toBuffer()

  return {
    url: `/uploads/seed/${filename}`,
    width: 1200,
    height: 900,
    blurDataUrl: `data:image/webp;base64,${tiny.toString('base64')}`,
  }
}
