-- DropIndex
DROP INDEX "claims_itemId_idx";

-- CreateIndex
CREATE INDEX "claims_itemId_status_idx" ON "claims"("itemId", "status");

-- ─────────────────────────────────────────────────────────────
-- Hai index dưới đây không khai báo được trong schema.prisma vì Prisma chưa
-- hỗ trợ GIN index và extension. Chúng được viết tay bằng SQL, và Prisma vẫn
-- áp dụng chúng bình thường khi chạy migrate.
--
-- 1. GIN trên cột mảng `keywords`.
--    Truy vấn `keywords: { hasSome: [...] }` dịch ra SQL là `keywords && ARRAY[...]`.
--    Không có index, Postgres phải đọc từng row và so mảng — chi phí tăng
--    tuyến tính theo số tin. GIN đảo ngược quan hệ đó: nó lưu "từ khoá X có ở
--    những row nào", nên tìm theo từ khoá trở thành tra bảng.
--
-- 2. GIN trigram trên `searchText`.
--    Truy vấn `searchText: { contains: '...' }` dịch ra `LIKE '%...%'`. Dấu %
--    ở đầu khiến index B-tree thông thường vô dụng. Extension pg_trgm cắt chuỗi
--    thành các cụm ba ký tự và index chúng, nhờ vậy LIKE hai đầu vẫn dùng được
--    index. Nó cũng cho phép tìm gần đúng bằng toán tử `%` sau này.
--
-- ĐÁNH ĐỔI: mỗi index làm chậm thao tác ghi và tốn thêm dung lượng. Với hệ
-- thống này, tỷ lệ đọc trên ghi vào khoảng vài trăm trên một, nên đánh đổi đó
-- rõ ràng có lợi.
-- ─────────────────────────────────────────────────────────────

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS "items_keywords_gin_idx" ON "items" USING GIN ("keywords");

CREATE INDEX IF NOT EXISTS "items_search_text_trgm_idx"
  ON "items" USING GIN ("searchText" gin_trgm_ops);
