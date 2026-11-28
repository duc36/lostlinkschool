/**
 * tests/setup.ts — chạy trước mọi file test.
 *
 * Giữ mức tối thiểu: chỉ nạp matcher của jest-dom, và cố định múi giờ để test
 * định dạng ngày không đổi kết quả theo máy chạy nó.
 */

import '@testing-library/jest-dom/vitest'

process.env.TZ = 'Asia/Ho_Chi_Minh'
