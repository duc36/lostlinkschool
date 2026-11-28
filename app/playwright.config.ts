/**
 * playwright.config.ts — cấu hình test end-to-end.
 *
 * Test e2e mở một trình duyệt thật, bấm những nút thật, và kiểm cái người dùng
 * thật nhìn thấy. Nó chậm hơn test đơn vị hàng trăm lần, nên số lượng phải ít
 * và mỗi test phải kiểm một luồng có giá trị.
 *
 * `webServer` bảo Playwright tự khởi động `npm run dev` trước khi chạy test,
 * và tự tắt sau khi xong. Nhờ vậy `npm run e2e` chạy được từ máy trống, không
 * cần nhớ mở server ở một cửa sổ khác.
 *
 * Một cái bẫy đã cắn thật một lần, và cách chống nó nằm ở `use.extraHTTPHeaders`
 * phía dưới. `reuseExistingServer` khiến Playwright dùng luôn server nào đang
 * nghe ở cổng 3000 — và nếu bạn đang mở sẵn `npm run dev` ở một cửa sổ khác thì
 * server ấy khởi động **không** kèm `DISABLE_RATE_LIMIT`. Bộ test đăng nhập hơn
 * tám lần, hạn mức chặn, và bạn nhận về một loạt test đỏ kèm thông báo chẳng
 * liên quan gì tới nguyên nhân: "không tìm thấy nút Menu tài khoản".
 *
 * Đổi cổng không cứu được, vì Next 16 từ chối chạy hai dev server trong cùng
 * một thư mục. Cách chống đúng là để **request** mang theo dấu hiệu tắt hạn mức,
 * thay vì để **server** mang nó — nhờ vậy nó đúng bất kể server được ai khởi
 * động và khởi động thế nào.
 */

import { defineConfig, devices } from '@playwright/test'

const PORT = 3000
const BASE_URL = `http://localhost:${PORT}`

export default defineConfig({
  testDir: './e2e',
  // Mỗi file test chạy song song với file khác, nhưng các test trong cùng file
  // chạy tuần tự — vì chúng dùng chung một database.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],

  use: {
    baseURL: BASE_URL,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    // Chỉ giữ lại dấu vết khi test đỏ. Giữ mọi lần chạy sẽ đầy ổ đĩa rất nhanh.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    // Dấu hiệu tắt hạn mức đi kèm từng request, nên nó đúng kể cả khi Playwright
    // dùng lại một server do bạn tự khởi động. `enforceRateLimit` chỉ nghe theo
    // header này khi NODE_ENV khác 'production' — xem src/lib/rate-limit.ts.
    extraHTTPHeaders: { 'x-e2e-no-rate-limit': '1' },
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    // Một project mobile để bắt những lỗi chỉ xuất hiện ở màn hình nhỏ —
    // menu che nút, chữ tràn, vùng chạm quá bé.
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],

  webServer: {
    command: 'npm run dev',
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: 'ignore',
    stderr: 'pipe',
    env: {
      // Bộ test đăng nhập hàng chục lần trong vài phút từ cùng một IP. Hạn mức
      // 8 lần / 15 phút — đúng với người thật — sẽ làm đỏ mọi test sau lần thứ
      // tám. Cờ này chỉ có tác dụng khi NODE_ENV khác 'production'.
      DISABLE_RATE_LIMIT: '1',
    },
  },
})
