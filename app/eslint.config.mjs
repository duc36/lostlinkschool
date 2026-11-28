/**
 * eslint.config.mjs — cấu hình ESLint dạng "flat config".
 *
 * ESLint 9 bỏ hẳn `.eslintrc.json` và chuyển sang file này. Khác biệt lớn nhất:
 * cấu hình là một **mảng JavaScript** chứ không phải một object JSON, nên
 * `import` được config của người khác thay vì viết tên nó thành chuỗi.
 *
 * `eslint-config-next` 16 đã xuất thẳng flat config qua hai đường dẫn con, nên
 * không cần lớp cầu `FlatCompat` nữa. Dùng `FlatCompat` với bộ này còn gây lỗi
 * "Converting circular structure to JSON" — plugin react tự tham chiếu vòng, và
 * lớp cầu cố serialize nó ra JSON để báo lỗi.
 */

import nextCoreWebVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'

const config = [
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      // Thư mục Prisma sinh ra. Không sửa tay, nên cũng không kiểm.
      'src/generated/**',
      'coverage/**',
      'playwright-report/**',
      'test-results/**',
      'public/**',
    ],
  },

  ...nextCoreWebVitals,
  ...nextTypeScript,

  {
    rules: {
      // Biến chưa dùng đặt tên bắt đầu bằng `_` là cách nói "tôi biết, và cố ý".
      // Hay gặp nhất ở tham số đầu của Server Action: `(_prevState, formData)`.
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // `any` là cảnh báo chứ không phải lỗi: có vài chỗ ép kiểu ở ranh giới
      // với cột Json của Prisma mà viết đúng type sẽ dài hơn giá trị nó mang lại.
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },

  {
    // Test được phép làm vài thứ mà code chạy thật không nên làm.
    files: ['tests/**/*.{ts,tsx}', 'e2e/**/*.ts'],
    rules: {
      '@typescript-eslint/no-non-null-assertion': 'off',
      // Test dựng HTML rời để kiểm một component, không phải dựng một trang
      // Next.js. Ở đó `<a>` là đúng, và `<Link>` còn cần router context.
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
]

export default config
