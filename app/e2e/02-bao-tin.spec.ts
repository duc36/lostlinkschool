/**
 * e2e/02-bao-tin.spec.ts — luồng đăng nhập rồi đăng tin báo mất.
 *
 * Đây là luồng quan trọng nhất của sản phẩm, nên nó được test end-to-end thật:
 * mở trình duyệt, gõ vào ô, bấm qua năm bước, gửi, và kiểm tin đã lên trang.
 *
 * Test dùng tài khoản seed (`duc@lostlink.school`). Nó tạo dữ liệu thật trong
 * database dev — đó là chủ đích. Muốn về trạng thái sạch thì chạy
 * `npm run db:reset`.
 */

import { expect, test, type Page } from '@playwright/test'

const ACCOUNT = { email: 'duc@lostlink.school', password: 'lostlink123' }

async function signIn(page: Page) {
  await page.goto('/dang-nhap')
  await page.getByLabel('Email').fill(ACCOUNT.email)
  await page.getByLabel('Mật khẩu').fill(ACCOUNT.password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  // Đăng nhập xong thì header đổi: nút đăng nhập biến mất, avatar hiện ra.
  await expect(page.getByRole('button', { name: 'Menu tài khoản' })).toBeVisible({
    timeout: 20_000,
  })
}

test.describe('Đăng nhập', () => {
  test('báo lỗi chung khi sai mật khẩu, không nói rõ sai ở đâu', async ({ page }) => {
    await page.goto('/dang-nhap')
    await page.getByLabel('Email').fill(ACCOUNT.email)
    await page.getByLabel('Mật khẩu').fill('sai-mat-khau-123')
    await page.getByRole('button', { name: 'Đăng nhập' }).click()

    // `getByRole('alert')` cũng khớp phần tử thông báo chuyển trang mà Next.js
    // tự chèn (`#__next-route-announcer__`). Thu hẹp về đúng thẻ <p> của form.
    const alert = page.locator('p[role="alert"]')
    await expect(alert).toBeVisible()
    await expect(alert).toContainText('Email hoặc mật khẩu không đúng')
    // Không được lộ thông tin "email này có tồn tại".
    await expect(alert).not.toContainText('không tồn tại')
  })

  test('vào được trang cá nhân sau khi đăng nhập', async ({ page }) => {
    await signIn(page)
    await page.goto('/toi')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByText('điểm việc tốt').first()).toBeVisible()
  })
})

test.describe('Đăng tin báo mất', () => {
  test('đi hết năm bước và tin xuất hiện trên trang chi tiết', async ({ page }) => {
    await signIn(page)
    await page.goto('/bao-mat')

    const stamp = Date.now().toString().slice(-6)
    const title = `Máy tính Casio kiểm thử ${stamp}`

    // ── Bước 1: món đồ gì ────────────────────────────────
    await page.getByLabel('Bạn mất món gì?').fill(title)
    await page
      .getByLabel('Mô tả chi tiết')
      .fill(
        `Máy tính Casio màu đen dùng cho bài test tự động số ${stamp}. Mặt sau có dán sticker ghi 12A1 và một vết xước dài ở góc phải.`,
      )
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 2: trông thế nào ────────────────────────────
    await expect(page.getByText('Bước 2 / 5')).toBeVisible()
    await page.getByLabel('Hãng hoặc model').fill('Casio')
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 3: ở đâu, lúc nào ───────────────────────────
    await expect(page.getByText('Bước 3 / 5')).toBeVisible()
    await page.getByRole('button', { name: /A203/ }).first().click()
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 4: liên hệ ──────────────────────────────────
    await expect(page.getByText('Bước 4 / 5')).toBeVisible()
    await expect(page.getByLabel('Họ và tên')).not.toBeEmpty()
    await page.getByRole('button', { name: 'Tiếp tục' }).click()

    // ── Bước 5: kiểm lại và gửi ──────────────────────────
    await expect(page.getByText('Bước 5 / 5')).toBeVisible()
    await expect(page.getByText(title).first()).toBeVisible()
    // Nút này vừa gửi form vừa gây chuyển trang, và cặp đó tạo ra một cuộc đua
    // đã cắn thật. `locator.click()` không chỉ bấm: nó cuộn tới, chờ phần tử ổn
    // định, bấm, rồi kiểm lại xem phần tử còn đó không. Bước cuối chính là chỗ
    // hỏng — Server Action chạy xong, `router.push` chuyển sang trang chi tiết,
    // nút biến mất, và Playwright kết luận cú bấm chưa hoàn tất nên thử lại một
    // phần tử không còn tồn tại. Test đỏ sau 45 giây trong khi tin ĐÃ đăng thành
    // công: ảnh chụp lúc lỗi cho thấy đúng trang chi tiết của tin vừa tạo.
    //
    // `dispatchEvent('click')` gửi thẳng sự kiện vào node — không cuộn, không
    // chờ ổn định, không kiểm lại sau đó — nên không có gì để thử lại. Dùng được
    // ở đây vì dòng ngay trên đã khẳng định bước 5 hiện ra, và vì thứ ta thật sự
    // muốn đo nằm ở dòng dưới: URL có chuyển sang trang chi tiết không.
    await page.getByRole('button', { name: 'Gửi tin báo mất' }).dispatchEvent('click')
    await expect(page).toHaveURL(/\/tin\/L\d{3}\?vua-dang=1/, { timeout: 25_000 })
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
    // `.first()` vì cùng câu này xuất hiện hai chỗ: băng chúc mừng trên trang,
    // và toast góc màn hình. Cả hai đều đúng, chỉ cần một cái để khẳng định.
    await expect(page.getByText(/Đã đăng tin/).first()).toBeVisible()
  })

  test('chặn đi tiếp khi chưa điền đủ ở bước một', async ({ page }) => {
    await signIn(page)
    await page.goto('/bao-mat')

    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    // Vẫn ở bước 1, và có thông báo lỗi.
    await expect(page.getByText('Bước 1 / 5')).toBeVisible()
  })
})

test.describe('Bản xem trước của form', () => {
  test('cập nhật theo từng chữ người dùng gõ', async ({ page }) => {
    await signIn(page)
    await page.goto('/bao-mat')

    // Khoanh vùng vào đúng khối xem trước. Nếu tìm trên cả trang, chữ sẽ khớp
    // nhầm với bước "Kiểm lại" — bước đó vẫn nằm trong DOM, chỉ bị ẩn bằng CSS.
    const preview = page.getByRole('complementary', { name: 'Xem trước tin' })

    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toBeVisible()

    await page.getByLabel('Bạn mất món gì?').fill('Bình nước màu xanh')
    await expect(preview.getByText('Tên món đồ sẽ hiện ở đây')).toHaveCount(0)
    await expect(preview.getByText('Bình nước màu xanh')).toBeVisible()
  })
})
