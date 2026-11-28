/**
 * e2e/03-quy-trinh-tra-do.spec.ts — luồng nhận lại đồ, từ đầu tới lúc bàn giao.
 *
 * Test này chạy qua bốn vai khác nhau trong một kịch bản:
 *
 *   1. học sinh B đăng tin nhặt được một món đồ
 *   2. học sinh A thấy tin, gửi yêu cầu nhận kèm câu trả lời xác minh
 *   3. giám thị mở yêu cầu, duyệt, và nhận được mã bàn giao sáu số
 *   4. giám thị nhập mã, hệ thống đánh dấu món đồ đã trả
 *
 * Đây là test dài nhất và chậm nhất trong bộ. Nó xứng đáng tồn tại vì nó là
 * đường đi mà nếu hỏng thì cả hệ thống mất lý do tồn tại — và vì nó đi qua
 * đúng những chỗ mà test đơn vị không với tới được: chuyển trang, session của
 * hai người khác nhau, và một máy trạng thái trải trên nhiều request.
 *
 * `test.describe.serial` bắt các test chạy đúng thứ tự và dừng cả nhóm khi một
 * bước hỏng — vì bước sau vô nghĩa nếu bước trước chưa xong.
 */

import { expect, test, type Page } from '@playwright/test'

const FINDER = { email: 'hs02@lostlink.school', password: 'lostlink123' }
const OWNER = { email: 'duc@lostlink.school', password: 'lostlink123' }
const STAFF = { email: 'giamthi@lostlink.school', password: 'lostlink123' }

const STAMP = Date.now().toString().slice(-6)
const ITEM_TITLE = `Bình giữ nhiệt kiểm thử ${STAMP}`

/** Đăng nhập rồi trả về trang đã sẵn sàng. */
async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto('/dang-nhap')
  await page.getByLabel('Email').fill(account.email)
  await page.getByLabel('Mật khẩu').fill(account.password)
  await page.getByRole('button', { name: 'Đăng nhập' }).click()
  await expect(page.getByRole('button', { name: 'Menu tài khoản' })).toBeVisible({
    timeout: 20_000,
  })
}

test.describe.serial('Từ lúc nhặt được tới lúc trả xong', () => {
  let itemUrl = ''
  let claimUrl = ''
  let handoverCode = ''

  test('học sinh B đăng tin nhặt được đồ', async ({ page }) => {
    await signIn(page, FINDER)
    await page.goto('/bao-nhat')

    await page.getByLabel('Bạn nhặt được món gì?').fill(ITEM_TITLE)
    await page
      .getByLabel('Mô tả chi tiết')
      .fill(
        `Nhặt được một bình giữ nhiệt màu xanh ở căn tin trong bài test số ${STAMP}. Trên thân bình có dán sticker hình con mèo trắng.`,
      )
    // Khẳng định số bước sau mỗi lần bấm. Không có những dòng này, khi test đỏ
    // ta chỉ biết "nút cuối không bấm được" mà không biết nó kẹt ở bước nào.
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await expect(page.getByText('Bước 2 / 5')).toBeVisible()

    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await expect(page.getByText('Bước 3 / 5')).toBeVisible()

    await page
      .getByRole('button', { name: /Căn tin/ })
      .first()
      .click()
    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await expect(page.getByText('Bước 4 / 5')).toBeVisible()

    // Bước 4 của tin nhặt được có thêm khối "Món đồ đang ở đâu?".
    // Ô radio thật bị ẩn bằng `sr-only` để thẻ bao ngoài đóng vai nút bấm.
    // Bấm vào chính thẻ đó, đúng như người dùng làm.
    await page.locator('label:has(input[name="storageState"][value="AT_OFFICE"])').click()

    await page.getByRole('button', { name: 'Tiếp tục' }).click()
    await expect(page.getByText('Bước 5 / 5')).toBeVisible()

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
    await page.getByRole('button', { name: 'Gửi tin nhặt được' }).dispatchEvent('click')
    await expect(page).toHaveURL(/\/tin\/F\d{3}/, { timeout: 25_000 })

    itemUrl = new URL(page.url()).pathname
    expect(itemUrl).toMatch(/^\/tin\/F\d{3}$/)
  })

  test('học sinh A gửi yêu cầu nhận lại đồ', async ({ page }) => {
    await signIn(page, OWNER)
    await page.goto(itemUrl)

    await page.getByRole('button', { name: 'Đây là đồ của tôi' }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('Xác minh chủ sở hữu')

    // Trả lời hết các câu xác minh. Số câu thay đổi theo loại đồ, nên đếm
    // động thay vì viết cứng.
    const answers = dialog.getByRole('textbox')
    const count = await answers.count()
    for (let i = 0; i < count; i++) {
      await answers.nth(i).fill(`Câu trả lời kiểm thử số ${i + 1} cho phiên ${STAMP}.`)
    }

    await dialog.getByRole('button', { name: 'Gửi yêu cầu' }).click()
    await expect(dialog).toBeHidden({ timeout: 20_000 })

    // Trang chi tiết giờ hiện trạng thái yêu cầu thay vì nút gửi.
    await page.reload()
    await expect(page.getByText('Yêu cầu của bạn đang chờ')).toBeVisible()

    const detailLink = page.getByRole('link', { name: 'Xem chi tiết yêu cầu' })
    await expect(detailLink).toBeVisible()
    claimUrl = (await detailLink.getAttribute('href')) ?? ''
    expect(claimUrl).toMatch(/^\/toi\/yeu-cau\//)
  })

  test('giám thị duyệt yêu cầu và nhận mã bàn giao', async ({ page }) => {
    await signIn(page, STAFF)
    await page.goto('/admin/claims')

    await expect(page.getByRole('heading', { name: 'Yêu cầu nhận lại đồ' })).toBeVisible()
    await page.getByText(ITEM_TITLE).first().click()

    await expect(page).toHaveURL(/\/admin\/claims\//)
    await expect(page.getByText('MÓN ĐỒ ĐANG XÉT')).toBeVisible()
    await expect(page.getByText('Câu trả lời của người xin nhận')).toBeVisible()

    await page.getByRole('button', { name: 'Duyệt và sinh mã bàn giao' }).click()

    const codeBox = page.getByText(/^\d{6}$/).first()
    await expect(codeBox).toBeVisible({ timeout: 20_000 })
    handoverCode = (await codeBox.innerText()).trim()
    expect(handoverCode).toMatch(/^\d{6}$/)
  })

  test('mã sai bị từ chối, mã đúng hoàn tất bàn giao', async ({ page }) => {
    await signIn(page, STAFF)
    await page.goto('/admin/claims')
    await page.getByText(ITEM_TITLE).first().click()

    const codeInput = page.getByLabel('Nhập mã học sinh đọc cho bạn')
    await expect(codeInput).toBeVisible()

    // Mã sai: hệ thống phải từ chối, và KHÔNG được đánh dấu đã trả.
    const wrongCode = handoverCode === '000000' ? '111111' : '000000'
    await codeInput.fill(wrongCode)
    await page.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click()
    await expect(page.getByText(/Mã bàn giao không đúng/)).toBeVisible({ timeout: 20_000 })

    // Mã đúng: hoàn tất.
    await codeInput.fill(handoverCode)
    await page.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click()
    await expect(page.getByText('Đã bàn giao xong')).toBeVisible({ timeout: 20_000 })
  })

  test('món đồ được đánh dấu đã trả và người nhặt được cộng điểm', async ({ page }) => {
    await page.goto(itemUrl)
    await expect(page.getByText('Đã trả', { exact: false }).first()).toBeVisible()

    await signIn(page, FINDER)
    await page.goto('/toi')
    // Nhật ký việc tốt phải có dòng ghi món đồ đã về đúng tay chủ.
    await expect(page.getByText('Đồ đã về đúng tay chủ').first()).toBeVisible()
  })
})
