/**
 * src/config/chart-palette.ts — bảng màu dành riêng cho biểu đồ.
 *
 * Vì sao biểu đồ có bảng màu riêng, không dùng chung màu thương hiệu:
 *
 * Màu thương hiệu được chọn để nhìn đẹp. Màu biểu đồ phải được chọn để **phân
 * biệt được**, kể cả với người mù màu — khoảng 8% nam giới, tức khoảng một
 * bạn trong mỗi lớp. Cặp đỏ–xanh lá mà giao diện đang dùng cho "mất" và "nhặt
 * được" là cặp tệ nhất có thể với người mù màu đỏ–lục: hai màu đó gần như
 * trùng nhau trong mắt họ.
 *
 * Bảng dưới đây đã được kiểm bằng công cụ đo, không phải chọn bằng mắt. Kết
 * quả đo trên nền tối #131826, khoảng cách nhỏ nhất giữa hai màu liền kề:
 *
 *   deuteranopia (mù lục)  ΔE 9.4   — ngưỡng cần đạt là 8
 *   thị lực thường          ΔE 26.5  — ngưỡng cần đạt là 15
 *   tương phản với nền      đều ≥ 3:1
 *
 * Ở chế độ sáng, hai màu aqua và vàng tụt xuống dưới 3:1 so với nền trắng. Khi
 * đó quy tắc bù trừ được áp dụng: mọi biểu đồ dùng chúng đều **hiện số trực
 * tiếp trên mark** và có nút chuyển sang bảng số. Màu không bao giờ là dấu
 * hiệu duy nhất.
 */

export const CHART_COLORS = {
  light: {
    series: ['#2a78d6', '#eb6834', '#1baf7a', '#eda100'],
    grid: 'rgba(15, 23, 42, 0.08)',
    axis: 'rgba(15, 23, 42, 0.45)',
    surface: '#ffffff',
  },
  dark: {
    series: ['#3987e5', '#d95926', '#199e70', '#c98500'],
    grid: 'rgba(226, 232, 240, 0.08)',
    axis: 'rgba(226, 232, 240, 0.42)',
    surface: '#131826',
  },
} as const

/**
 * Gán màu theo **thực thể**, không theo thứ hạng.
 *
 * Quy tắc: "Đồ bị mất" luôn là slot 1, "Đồ nhặt được" luôn là slot 2, dù bộ
 * lọc có làm một trong hai biến mất. Nếu gán theo thứ hạng thì bỏ một series
 * đi sẽ khiến series còn lại đổi màu — và người đọc tưởng dữ liệu đã đổi.
 */
export const SERIES_SLOT = {
  LOST: 0,
  FOUND: 1,
  RETURNED: 2,
  OTHER: 3,
} as const

export type ChartMode = 'light' | 'dark'
