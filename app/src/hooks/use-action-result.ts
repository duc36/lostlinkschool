'use client'

/**
 * src/hooks/use-action-result.ts — phản ứng khi một Server Action vừa chạy xong.
 *
 * Cùng một đoạn mười dòng này từng được chép ở tám component khác nhau: hiện
 * toast, đóng hộp thoại, chuyển trang, làm mới dữ liệu. Chép tám lần nghĩa là
 * tám cơ hội để một bản quên `router.refresh()` hoặc quên kiểm `nonce`.
 *
 * ── Vì sao cần `nonce` ──
 * `useActionState` giữ nguyên object state cho tới lần chạy kế tiếp. Nếu chỉ
 * theo dõi `state.ok`, thì một action thất bại hai lần liên tiếp với cùng thông
 * báo sẽ không kích hoạt effect lần thứ hai — người dùng bấm nút, thấy không có
 * gì xảy ra, và bấm tiếp. `nonce` đổi sau **mỗi** lần chạy, kể cả khi kết quả
 * giống hệt lần trước.
 *
 * ── Vì sao đây là chỗ hợp lệ để dùng effect ──
 * React khuyên tránh `useEffect` chỉ để đồng bộ state với state. Ở đây thì
 * khác: kết quả của một action là một **sự kiện từ bên ngoài** vừa tới, và
 * phản ứng với nó là hiện toast, đổi URL, gọi lại server — những việc không
 * tính ra được trong lúc render. Đó đúng là công dụng của effect.
 */

import { useEffect, useRef } from 'react'
import type { ActionState } from '@/server/actions/types'

export type ActionResultHandlers<T> = {
  /** Chạy khi action trả về `ok: true`. */
  onSuccess?: (data: T | undefined, message: string | undefined) => void
  /** Chạy khi action trả về `ok: false` kèm thông báo. */
  onError?: (message: string, errors: Record<string, string> | undefined) => void
}

export function useActionResult<T>(
  state: ActionState<T>,
  { onSuccess, onError }: ActionResultHandlers<T>,
) {
  /*
   * Giữ handler trong ref để effect chỉ phụ thuộc vào `nonce`. Không có bước
   * này, một hàm inline viết trực tiếp ở chỗ gọi sẽ tạo tham chiếu mới ở mỗi
   * lần render và làm effect chạy lại liên tục.
   *
   * Việc gán phải nằm trong effect, không nằm thẳng trong thân hook. Ghi vào
   * `ref.current` giữa lúc render là một tác dụng phụ trong một hàm đáng lẽ
   * phải thuần — với chế độ render đồng thời của React, hàm render có thể bị
   * bỏ dở và chạy lại, khiến ref mang giá trị của một lần render không bao giờ
   * được dùng tới.
   *
   * Effect này khai báo trước effect xử lý `nonce` bên dưới, và React chạy
   * effect theo đúng thứ tự khai báo, nên handler luôn là bản mới nhất khi
   * effect kia đọc tới.
   */
  const handlers = useRef<ActionResultHandlers<T>>({ onSuccess, onError })

  useEffect(() => {
    handlers.current = { onSuccess, onError }
  })

  const lastNonce = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!state.nonce || state.nonce === lastNonce.current) return
    lastNonce.current = state.nonce

    if (state.ok) {
      handlers.current.onSuccess?.(state.data, state.message)
    } else if (state.message) {
      handlers.current.onError?.(state.message, state.errors)
    }
  }, [state])
}
