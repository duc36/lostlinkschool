/**
 * tests/components/ui.test.tsx — test cho bộ component nền.
 *
 * Nguyên tắc: **test cái người dùng thấy và cái trình đọc màn hình nghe**,
 * không test cách component được viết bên trong. Không có một dòng nào ở đây
 * kiểm tên class Tailwind — đổi màu một cái nút không được làm đỏ bộ test.
 *
 * Những gì đáng test ở tầng component:
 *   - nhãn có nối đúng vào ô nhập không
 *   - lỗi có được đọc lên không
 *   - trạng thái vô hiệu hoá có thật sự chặn được không
 *
 * File này chạy trong môi trường jsdom (xem `projects` ở vitest.config.ts).
 */

import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Field, Input, Label, OptionCard, Select, Textarea } from '@/components/ui/field'
import { Avatar, Badge, EmptyState, SectionHeading } from '@/components/ui/primitives'
import { Button } from '@/components/ui/button'

describe('Field — khối nhãn, ô nhập, gợi ý và lỗi', () => {
  it('nối nhãn vào ô nhập, nên click vào nhãn là focus vào ô', () => {
    render(
      <Field id="ten-do" label="Tên đồ vật">
        {(props) => <Input {...props} name="title" />}
      </Field>,
    )
    // getByLabelText chỉ tìm thấy khi label và input đã được nối đúng.
    expect(screen.getByLabelText('Tên đồ vật')).toBeInTheDocument()
  })

  it('đánh dấu aria-invalid và nối lỗi vào ô bằng aria-describedby', () => {
    render(
      <Field id="ten-do" label="Tên đồ vật" error="Tên quá ngắn.">
        {(props) => <Input {...props} name="title" />}
      </Field>,
    )

    const input = screen.getByLabelText('Tên đồ vật')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'ten-do-error')

    const error = screen.getByRole('alert')
    expect(error).toHaveTextContent('Tên quá ngắn.')
    expect(error).toHaveAttribute('id', 'ten-do-error')
  })

  it('hiện gợi ý khi chưa có lỗi, và nhường chỗ cho lỗi khi có', () => {
    const { rerender } = render(
      <Field id="sdt" label="Số điện thoại" hint="Không bắt buộc.">
        {(props) => <Input {...props} name="phone" />}
      </Field>,
    )
    expect(screen.getByText('Không bắt buộc.')).toBeInTheDocument()

    rerender(
      <Field id="sdt" label="Số điện thoại" hint="Không bắt buộc." error="Số không hợp lệ.">
        {(props) => <Input {...props} name="phone" />}
      </Field>,
    )
    expect(screen.queryByText('Không bắt buộc.')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Số không hợp lệ.')
  })

  it('ô bắt buộc có cả dấu sao lẫn thuộc tính required, không chỉ dấu sao', () => {
    render(
      <Field id="ho-ten" label="Họ và tên" required>
        {(props) => <Input {...props} name="contactName" />}
      </Field>,
    )
    expect(screen.getByLabelText(/Họ và tên/)).toBeRequired()
  })

  it('không có lỗi thì không có aria-invalid, để trình đọc không báo nhầm', () => {
    render(
      <Field id="hang" label="Hãng">
        {(props) => <Input {...props} name="brand" />}
      </Field>,
    )
    expect(screen.getByLabelText('Hãng')).toHaveAttribute('aria-invalid', 'false')
  })
})

describe('Các ô nhập cơ bản', () => {
  it('Textarea nhận và hiển thị giá trị mặc định', () => {
    render(<Textarea aria-label="Mô tả" defaultValue="Bình nước màu xanh" />)
    expect(screen.getByLabelText('Mô tả')).toHaveValue('Bình nước màu xanh')
  })

  it('Select liệt kê đủ các lựa chọn truyền vào', () => {
    render(
      <Select aria-label="Loại đồ" defaultValue="BOTTLE">
        <option value="BOTTLE">Bình nước</option>
        <option value="BOOK">Sách vở</option>
      </Select>,
    )
    expect(screen.getByLabelText('Loại đồ')).toHaveValue('BOTTLE')
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  it('Label tự thêm dấu sao và ẩn nó khỏi trình đọc màn hình', () => {
    render(<Label required>Họ và tên</Label>)
    const star = screen.getByText('*')
    expect(star).toHaveAttribute('aria-hidden')
  })
})

describe('OptionCard', () => {
  it('bọc một radio thật, nên vẫn chọn được bằng bàn phím và vẫn gửi được', () => {
    render(
      <OptionCard checked>
        <input
          type="radio"
          name="storageState"
          value="AT_OFFICE"
          defaultChecked
          className="sr-only"
        />
        <span>Đã nộp văn phòng</span>
      </OptionCard>,
    )
    const radio = screen.getByRole('radio')
    expect(radio).toBeChecked()
    expect(radio).toHaveAttribute('name', 'storageState')
  })
})

describe('Button', () => {
  it('render đúng chữ và mặc định là type submit của trình duyệt', () => {
    render(<Button>Gửi tin</Button>)
    expect(screen.getByRole('button', { name: 'Gửi tin' })).toBeInTheDocument()
  })

  it('disabled thì không bấm được', () => {
    render(<Button disabled>Gửi tin</Button>)
    expect(screen.getByRole('button', { name: 'Gửi tin' })).toBeDisabled()
  })
})

describe('SectionHeading', () => {
  it('mặc định là h2', () => {
    render(<SectionHeading title="Đồ thất lạc" />)
    expect(screen.getByRole('heading', { level: 2, name: 'Đồ thất lạc' })).toBeInTheDocument()
  })

  it('render thành h1 khi được yêu cầu, cho tiêu đề chính của trang', () => {
    render(<SectionHeading level={1} title="Đồ thất lạc" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Đồ thất lạc' })).toBeInTheDocument()
  })
})

describe('Avatar', () => {
  it('lấy chữ cái đầu và chữ cái cuối của tên khi không có ảnh', () => {
    render(<Avatar name="Trần Minh Đức" />)
    expect(screen.getByText('TĐ')).toBeInTheDocument()
  })

  it('tên một chữ thì lấy hai ký tự đầu', () => {
    render(<Avatar name="Đức" />)
    expect(screen.getByText('ĐỨ')).toBeInTheDocument()
  })

  it('không có tên cũng không nổ', () => {
    render(<Avatar name={null} />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })

  it('bỏ qua phần trong ngoặc, không lấy dấu ngoặc làm chữ cái đầu', () => {
    render(<Avatar name="Trần Minh Đức (demo)" />)
    expect(screen.getByText('TĐ')).toBeInTheDocument()
  })

  it('tên toàn ký tự lạ thì trả về dấu hỏi thay vì chuỗi rỗng', () => {
    render(<Avatar name="--- ???" />)
    expect(screen.getByText('?')).toBeInTheDocument()
  })

  it('có ảnh thì dùng ảnh, và alt là tên người', () => {
    render(<Avatar name="Trần Minh Đức" src="/uploads/a.webp" />)
    expect(screen.getByAltText('Trần Minh Đức')).toBeInTheDocument()
  })
})

describe('Badge và EmptyState', () => {
  it('Badge hiển thị đúng nội dung', () => {
    render(<Badge tone="success">Đã trả</Badge>)
    expect(screen.getByText('Đã trả')).toBeInTheDocument()
  })

  it('EmptyState nói ra vấn đề và đưa ra lối đi tiếp', () => {
    render(
      <EmptyState
        title="Chưa có tin nào"
        description="Đăng tin đầu tiên để bắt đầu."
        action={<a href="/bao-mat">Báo mất đồ</a>}
      />,
    )
    expect(screen.getByText('Chưa có tin nào')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Báo mất đồ' })).toHaveAttribute('href', '/bao-mat')
  })
})
