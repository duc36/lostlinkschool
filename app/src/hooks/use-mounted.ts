'use client'

/**
 * src/hooks/use-mounted.ts — "component đã chạy ở trình duyệt chưa?"
 *
 * Cần cho những chỗ mà server không thể biết trước kết quả: theme người dùng
 * chọn nằm trong `localStorage`, và biểu đồ phải đổi bảng màu theo theme đó.
 * Render thẳng theo giá trị chưa biết sẽ gây hydration mismatch — HTML server
 * gửi xuống khác HTML React dựng lại ở trình duyệt.
 *
 * ── Vì sao không dùng `useState(false)` + `useEffect(() => setMounted(true))` ──
 * Cách đó chạy đúng, và là cách phổ biến nhất trên mạng. Nhưng nó gọi setState
 * ngay trong thân effect, tức là ép React render lần thứ hai ngay sau lần đầu.
 * `useSyncExternalStore` diễn đạt đúng ý hơn: "giá trị này đến từ bên ngoài
 * React, và server với client có hai câu trả lời khác nhau cho nó".
 *
 * Tham số thứ hai là snapshot ở client, tham số thứ ba là snapshot ở server.
 * Store không bao giờ phát tín hiệu thay đổi, nên `subscribe` trả về một hàm
 * huỷ rỗng.
 */

import { useSyncExternalStore } from 'react'

const subscribe = () => () => {}
const getClientSnapshot = () => true
const getServerSnapshot = () => false

export function useMounted(): boolean {
  return useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot)
}
