/**
 * src/app/manifest.ts — Web App Manifest.
 *
 * Next.js biến file này thành `/manifest.webmanifest`. Có nó thì trình duyệt
 * trên điện thoại cho phép "Thêm vào màn hình chính", và ứng dụng mở ra không
 * còn thanh địa chỉ — trông và dùng như một app thật.
 *
 * Đây là lựa chọn có chủ đích thay cho việc viết app Android riêng: cùng một
 * codebase, cài được bằng một lần bấm, không cần qua cửa hàng ứng dụng, và cập
 * nhật là tự động. Đánh đổi: không dùng được những API chỉ app gốc mới có.
 */

import type { MetadataRoute } from 'next'
import { siteConfig } from '@/config/site'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — Tìm đồ thất lạc trong trường`,
    short_name: siteConfig.shortName,
    description: siteConfig.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#080b14',
    theme_color: '#080b14',
    lang: 'vi',
    categories: ['education', 'utilities'],
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      {
        name: 'Báo mất đồ',
        short_name: 'Mất đồ',
        description: 'Đăng tin báo mất một món đồ',
        url: '/bao-mat',
      },
      {
        name: 'Báo nhặt được đồ',
        short_name: 'Nhặt được',
        description: 'Đăng tin về món đồ bạn nhặt được',
        url: '/bao-nhat',
      },
      {
        name: 'Quét mã QR',
        short_name: 'Quét QR',
        description: 'Quét mã QR dán tại phòng học',
        url: '/quet-qr',
      },
    ],
  }
}
