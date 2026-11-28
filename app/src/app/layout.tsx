/**
 * src/app/layout.tsx — layout gốc, bọc mọi trang trong ứng dụng.
 *
 * Đây là nơi đặt những thứ chỉ nên có đúng một lần trong cả trang web: thẻ
 * `<html>`, font, provider của theme, thanh thông báo toast, và metadata mặc
 * định. Layout gốc **không bao giờ** render lại khi chuyển trang, nên state
 * nằm ở đây (ví dụ menu đang mở) sẽ được giữ nguyên.
 */

import type { Metadata, Viewport } from 'next'
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google'
import { Toaster } from 'sonner'
import { siteConfig } from '@/config/site'
import { ThemeProvider } from '@/components/layout/theme-provider'
import { SiteHeader } from '@/components/layout/site-header'
import { SiteFooter } from '@/components/layout/site-footer'
import { getCurrentUser } from '@/server/session'
import './globals.css'

/**
 * `next/font` tải font lúc build rồi tự host, nên trình duyệt không phải gọi
 * sang Google. Bớt một DNS lookup, một kết nối TLS, và bớt luôn chuyện dữ liệu
 * người dùng bị gửi sang bên thứ ba.
 *
 * `display: 'swap'` nghĩa là: hiện chữ bằng font hệ thống trước, đổi sang font
 * thật khi tải xong. Người đọc thấy chữ ngay thay vì thấy khoảng trắng.
 */
const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
})

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: `${siteConfig.name} — Tìm đồ thất lạc trong trường học`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  keywords: ['đồ thất lạc', 'tìm đồ', 'trường học', 'lost and found', 'QR', 'học sinh'],
  authors: [{ name: siteConfig.school }],
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    url: siteConfig.url,
    siteName: siteConfig.name,
    title: `${siteConfig.name} — ${siteConfig.tagline}`,
    description: siteConfig.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
  },
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
  robots: { index: true, follow: true },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8fc' },
    { media: '(prefers-color-scheme: dark)', color: '#080b14' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser()

  return (
    <html
      lang="vi"
      // `scroll-behavior: smooth` được đặt ở globals.css. Thuộc tính này báo cho
      // Next.js biết đó là chủ đích, để nó không tự tắt cuộn mượt khi chuyển
      // trang — và để nó thôi in cảnh báo ở console dev.
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${beVietnam.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <ThemeProvider>
          {/* Link nhảy thẳng tới nội dung, hiện ra khi người dùng nhấn Tab.
              Người dùng bàn phím không phải Tab qua toàn bộ menu mỗi trang. */}
          <a
            href="#noi-dung"
            className="focus:bg-brand-600 sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:rounded-lg focus:px-4 focus:py-2 focus:text-white"
          >
            Bỏ qua phần đầu trang
          </a>

          <div className="relative flex min-h-dvh flex-col">
            <SiteHeader user={user} />
            <main id="noi-dung" className="flex-1">
              {children}
            </main>
            <SiteFooter />
          </div>

          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              classNames: {
                toast: 'glass !rounded-xl !text-[var(--fg)]',
                description: '!text-[var(--fg-muted)]',
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
