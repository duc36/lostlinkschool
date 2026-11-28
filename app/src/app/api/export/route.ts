/**
 * src/app/api/export/route.ts
 *
 * Xuất dữ liệu ra CSV cho nhà trường. Đây là tính năng nhỏ nhưng quan trọng
 * với người dùng thật: thầy cô cần một file mở được bằng Excel để đưa vào báo
 * cáo cuối học kỳ, chứ không cần một API.
 *
 * Hai chi tiết dễ sai với tiếng Việt trong Excel:
 *   1. Phải thêm BOM (Byte Order Mark) ở đầu file, nếu không Excel trên Windows
 *      đọc UTF-8 thành ký tự rác: "Bình nước" thành "BÃ¬nh nÆ°á»›c".
 *   2. Trường có chứa dấu phẩy, dấu ngoặc kép hoặc xuống dòng phải được bọc
 *      trong dấu ngoặc kép, và dấu ngoặc kép bên trong phải nhân đôi.
 */

import { db } from '@/server/db'
import { requireStaff } from '@/server/session'
import { CATEGORY_META, ITEM_STATUS_META, ITEM_KIND_META } from '@/config/taxonomy'
import { formatDateTime } from '@/lib/format'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function csvCell(value: unknown): string {
  const text = value == null ? '' : String(value)
  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

function toCsv(rows: Array<Record<string, unknown>>, headers: Array<[string, string]>): string {
  const head = headers.map(([, label]) => csvCell(label)).join(',')
  const body = rows.map((row) => headers.map(([key]) => csvCell(row[key])).join(',')).join('\r\n')
  return `﻿${head}\r\n${body}\r\n`
}

export async function GET(request: Request) {
  try {
    await requireStaff()
  } catch {
    return new Response('Bạn không có quyền xuất dữ liệu.', { status: 403 })
  }

  const kind = new URL(request.url).searchParams.get('kind') ?? 'items'

  if (kind === 'survey') {
    const rows = await db.surveyResponse.findMany({ orderBy: { createdAt: 'desc' } })
    const csv = toCsv(
      rows.map((r) => ({
        lop: r.respondentClass,
        khoi: r.grade,
        soDoMat: r.lostCount,
        soDoTimLai: r.recoveredCount,
        loaiDo: r.lostCategories.join(' | '),
        noiMat: r.lostLocations.join(' | '),
        ghiChu: r.comment,
        thoiGian: formatDateTime(r.createdAt),
      })),
      [
        ['lop', 'Lớp'],
        ['khoi', 'Khối'],
        ['soDoMat', 'Số đồ đã mất'],
        ['soDoTimLai', 'Số đồ tìm lại được'],
        ['loaiDo', 'Loại đồ hay mất'],
        ['noiMat', 'Nơi hay mất'],
        ['ghiChu', 'Ghi chú'],
        ['thoiGian', 'Thời gian trả lời'],
      ],
    )
    return csvResponse(csv, 'khao-sat-lostlink')
  }

  const items = await db.item.findMany({
    include: {
      location: { select: { code: true, name: true } },
      reporter: { select: { name: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 5000,
  })

  const csv = toCsv(
    items.map((item) => ({
      ma: item.publicId,
      loaiTin: ITEM_KIND_META[item.kind].label,
      trangThai: ITEM_STATUS_META[item.status].label,
      tenDo: item.title,
      phanLoai: CATEGORY_META[item.category].label,
      viTri: item.location ? `${item.location.code} — ${item.location.name}` : '',
      thoiDiem: formatDateTime(item.occurredAt),
      nguoiDang: item.reporter?.name ?? item.contactName,
      lop: item.contactClass,
      ngayDang: formatDateTime(item.createdAt),
      ngayXuLyXong: item.resolvedAt ? formatDateTime(item.resolvedAt) : '',
    })),
    [
      ['ma', 'Mã tin'],
      ['loaiTin', 'Loại tin'],
      ['trangThai', 'Trạng thái'],
      ['tenDo', 'Tên đồ vật'],
      ['phanLoai', 'Phân loại'],
      ['viTri', 'Vị trí'],
      ['thoiDiem', 'Thời điểm xảy ra'],
      ['nguoiDang', 'Người đăng'],
      ['lop', 'Lớp'],
      ['ngayDang', 'Ngày đăng'],
      ['ngayXuLyXong', 'Ngày xử lý xong'],
    ],
  )

  return csvResponse(csv, 'do-that-lac-lostlink')
}

function csvResponse(csv: string, basename: string) {
  const stamp = new Date().toISOString().slice(0, 10)
  return new Response(csv, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${basename}-${stamp}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
