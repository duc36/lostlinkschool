'use client'

/**
 * src/components/layout/theme-provider.tsx
 *
 * Bọc `next-themes` để bật chế độ sáng/tối.
 *
 * Vì sao cần một thư viện cho việc tưởng như đơn giản này: bài toán khó không
 * phải là đổi class, mà là tránh "flash" — khoảnh khắc trang hiện nền sáng
 * rồi mới nhảy sang nền tối. `next-themes` chèn một đoạn script chạy **trước**
 * khi trình duyệt vẽ frame đầu tiên, đọc localStorage và gắn class ngay lúc đó.
 */

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
      storageKey="lostlink-theme"
    >
      {children}
    </NextThemesProvider>
  )
}
