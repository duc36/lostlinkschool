/**
 * src/server/actions/types.ts — hình dạng chung của mọi Server Action.
 *
 * React 19 có `useActionState`, và nó cần action trả về một giá trị state
 * mới sau mỗi lần chạy. Thống nhất một hình dạng duy nhất cho giá trị đó thì
 * mọi form trong dự án dùng chung được một component hiển thị lỗi.
 *
 * Quy ước: Server Action **không ném lỗi ra ngoài**. Lỗi nghiệp vụ được biến
 * thành `{ ok: false, message }`. Chỉ lỗi lập trình mới để nó nổ, vì lúc đó
 * ta muốn nhìn thấy stack trace chứ không muốn nuốt nó đi.
 */

export type ActionState<T = unknown> = {
  ok: boolean
  /** Thông báo hiển thị cho người dùng. Luôn viết bằng tiếng Việt tự nhiên. */
  message?: string
  /** Lỗi theo từng field, khoá là tên field trong form. */
  errors?: Record<string, string>
  /** Dữ liệu trả về khi thành công. */
  data?: T
  /** Tăng mỗi lần chạy, để useEffect ở client biết là có kết quả mới. */
  nonce?: number
}

/**
 * State ban đầu của mọi form, trước khi action chạy lần nào.
 *
 * Kiểu là `ActionState<never>` chứ không phải `ActionState<unknown>`: `never`
 * gán được vào bất kỳ kiểu nào, nên cùng một hằng số này dùng được cho form trả
 * về `{ publicId }` lẫn form không trả về gì. Với `unknown` thì ngược lại —
 * TypeScript từ chối, và mỗi chỗ gọi phải tự ép kiểu.
 */
export const idleState: ActionState<never> = { ok: false, nonce: 0 }

export function fail<T = unknown>(
  message: string,
  errors?: Record<string, string>,
): ActionState<T> {
  return { ok: false, message, errors, nonce: Date.now() }
}

export function succeed<T>(message: string, data?: T): ActionState<T> {
  return { ok: true, message, data, nonce: Date.now() }
}
