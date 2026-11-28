/**
 * e2e/01-cong-khai.spec.ts — những trang ai cũng vào được.
 *
 * Quy tắc chọn selector trong toàn bộ bộ e2e: **tìm phần tử theo vai trò và
 * theo chữ người dùng đọc được**, không theo class hay id.
 *
 *   getByRole('link', { name: 'Bản đồ' })   ✅ bền, và mô tả đúng cái người dùng thấy
 *   locator('.glass-hover > a:nth-child(3)') ❌ hỏng ngay lần sửa CSS đầu tiên
 *
 * Cách thứ nhất còn có tác dụng phụ rất đáng giá: nếu không tìm được phần tử
 * theo vai trò, thường là vì phần tử đó cũng không dùng được bằng bàn phím
 * hoặc trình đọc màn hình. Test e2e viết đúng cách sẽ bắt luôn lỗi accessibility.
 */

import { expect, test } from '@playwright/test'

test.describe('Trang chủ', () => {
  test('hiện tiêu đề, số liệu sống và hai nút hành động chính', async ({ page }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/LostLink School/)

    // Tiêu đề bị tách thành từng từ bởi hiệu ứng SplitText, nên kiểm theo
    // heading cấp 1 chứ không kiểm chuỗi liền.
    const heading = page.getByRole('heading', { level: 1 })
    await expect(heading).toContainText('Mất đồ hôm nay')

    await expect(page.getByRole('link', { name: /Tôi bị mất đồ/ }).first()).toBeVisible()
    await expect(page.getByRole('link', { name: /Tôi nhặt được đồ/ }).first()).toBeVisible()

    // Số liệu phải là số thật đọc từ database, không phải chỗ trống.
    await expect(page.getByText(/Đang tìm\s+\d+\s+món đồ ngay lúc này/)).toBeVisible()
  })

  test('có đủ liên kết điều hướng chính', async ({ page, isMobile }) => {
    await page.goto('/')
    if (isMobile) {
      await page.getByRole('button', { name: 'Mở menu' }).click()
    }
    for (const label of ['Danh sách đồ', 'Bản đồ', 'Thống kê', 'Bảng vàng']) {
      await expect(page.getByRole('link', { name: label }).first()).toBeVisible()
    }
  })
})

test.describe('Danh sách đồ', () => {
  test('hiện thẻ tin và lọc được theo loại tin', async ({ page }) => {
    await page.goto('/tin')

    await expect(page.getByRole('heading', { name: 'Đồ thất lạc trong trường' })).toBeVisible()

    const cards = page.locator('article')
    await expect(cards.first()).toBeVisible()
    const totalBefore = await cards.count()
    expect(totalBefore).toBeGreaterThan(0)

    // Lọc chỉ còn đồ nhặt được: mọi thẻ phải mang nhãn "Nhặt được".
    await page.getByRole('button', { name: 'Đồ nhặt được' }).click()
    await expect(page).toHaveURL(/kind=FOUND/)
    await expect(cards.first()).toBeVisible()
    await expect(page.getByText('Mất', { exact: true })).toHaveCount(0)
  })

  test('tìm kiếm theo từ khoá lọc đúng kết quả', async ({ page }) => {
    await page.goto('/tin')

    await page.getByRole('searchbox', { name: 'Tìm kiếm đồ thất lạc' }).fill('bình')
    await expect(page).toHaveURL(/q=b/)

    const titles = page.locator('article h3')
    await expect(titles.first()).toBeVisible()
    // Ít nhất một kết quả phải nhắc tới bình. Không kiểm TẤT CẢ, vì bộ ghép
    // nối cố ý trả cả kết quả gần đúng.
    await expect(titles.filter({ hasText: /[Bb]ình/ }).first()).toBeVisible()
  })

  test('mở được trang chi tiết từ danh sách', async ({ page }) => {
    await page.goto('/tin')
    const firstTitle = await page.locator('article h3 a').first().innerText()
    await page.locator('article h3 a').first().click()

    await expect(page).toHaveURL(/\/tin\/[LF]\d{3}/)
    await expect(page.getByRole('heading', { level: 1, name: firstTitle })).toBeVisible()
  })
})

test.describe('Trang chi tiết', () => {
  test('che số điện thoại với người chưa đăng nhập', async ({ page }) => {
    await page.goto('/tin/F002')

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Bình giữ nhiệt')

    // Số bị che có dạng 0933***578. Không được có số 10 chữ số liền nhau.
    const contact = page.getByText(/\*\*\*/).first()
    await expect(contact).toBeVisible()

    const body = await page.locator('body').innerText()
    expect(body).not.toMatch(/\b0\d{9}\b/)
  })

  test('mời đăng nhập thay vì cho gửi yêu cầu nhận đồ', async ({ page }) => {
    await page.goto('/tin/F002')
    await expect(page.getByRole('link', { name: 'Đăng nhập' }).last()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Đây là đồ của tôi' })).toHaveCount(0)
  })
})

test.describe('Các trang còn lại', () => {
  const routes: Array<[string, RegExp]> = [
    ['/ban-do', /Đồ hay thất lạc ở đâu trong trường/],
    ['/thong-ke', /Con số thay cho cảm tính/],
    ['/bang-vang', /Trả lại đồ là một việc đáng được nhìn thấy/],
    ['/khao-sat', /Bạn hay mất gì ở trường/],
    ['/quet-qr', /Quét mã QR tại chỗ/],
    ['/gioi-thieu', /LostLink School là gì/],
    ['/huong-dan', /Hướng dẫn sử dụng/],
    ['/quy-dinh', /Quy định nhận lại đồ/],
    ['/rieng-tu', /Dữ liệu và quyền riêng tư/],
  ]

  for (const [route, headingPattern] of routes) {
    test(`${route} mở được và có tiêu đề đúng`, async ({ page }) => {
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(headingPattern)
    })
  }

  test('đường dẫn không tồn tại trả về trang 404 có lối ra', async ({ page }) => {
    await page.goto('/khong-co-trang-nay')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Không tìm thấy trang này')
    await expect(page.getByRole('link', { name: 'Về trang chủ' })).toBeVisible()
  })
})

test.describe('Khu quản trị', () => {
  test('chuyển hướng người chưa đăng nhập sang trang đăng nhập', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/dang-nhap/)
    await expect(page).toHaveURL(/callbackUrl/)
  })
})
