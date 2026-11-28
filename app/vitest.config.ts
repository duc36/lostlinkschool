/**
 * vitest.config.ts — cấu hình chạy test đơn vị.
 *
 * Hai môi trường trong cùng một lần chạy:
 *   node   cho hàm thuần (text-vi, score, validation) — nhanh nhất
 *   jsdom  cho component React, khi cần một DOM giả
 *
 * `environmentMatchGlobs` để mỗi file tự chọn môi trường theo đường dẫn, thay
 * vì bắt cả bộ test chạy trong jsdom — thứ chậm hơn node nhiều lần.
 */

import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Vite 7 hiểu thẳng `paths` trong tsconfig.json, không cần plugin ngoài nữa.
  resolve: { tsconfigPaths: true },
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',
    // Vitest 4 bo `environmentMatchGlobs`. Cach thay the: `projects`, moi
    // project mot moi truong. File test component nam trong tests/components.
    projects: [
      {
        extends: true,
        test: { name: 'unit', include: ['tests/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        test: {
          name: 'components',
          include: ['tests/components/**/*.test.tsx'],
          environment: 'jsdom',
        },
      },
    ],
    setupFiles: ['tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/lib/**', 'src/server/matching/**', 'src/config/**'],
    },
  },
})
