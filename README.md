# CandidateOS — Applicant Tracking System

Ứng dụng quản lý hồ sơ ứng viên dành cho HR, xây dựng bằng **React + TypeScript + Supabase**.

---

## Hướng dẫn chạy project

### 1. Clone & cài đặt

```bash
git clone <repo-url>
cd candidate-management/frontend
npm install
```

### 2. Tạo file `.env` file env đã được đẩy thẳng lên chỉ cần clone cho thuận tiện

```env
VITE_SUPABASE_URL=https://otcsaugudcrtbutsustz.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im90Y3NhdWd1ZGNydGJ1dHN1c3R6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzM4ODkzMjIsImV4cCI6MjA4OTQ2NTMyMn0.mx_eEM4kJsW8HFrbFVBTpIYaRke7MmRlFjqIvIsacAs
```

### 3. Chạy

```bash
npm run dev
```

---

## Lưu ý quan trọng

### RLS vs Realtime — Quyết định thiết kế

Đề bài có conflict giữa 2 yêu cầu:
- **RLS:** "Người dùng chỉ xem candidates do chính họ quản lý"
- **Realtime:** "Dashboard của **tất cả** người dùng phải cập nhật ngay lập tức"

Nếu mỗi HR chỉ thấy candidates của mình → Realtime không có ý nghĩa thực sự (chỉ 1 người dùng data đó).

**Giải pháp đã chọn:** HR xem được tất cả candidates, nhưng chỉ edit/delete candidates của mình.

Diễn giải lại RLS: "Người dùng chỉ có thể **thêm, cập nhật và xóa** candidates của mình" — còn xem thì tất cả HR trong công ty đều thấy. Đây là model thực tế hơn cho một hệ thống HR nội bộ.

Kết quả:
- HR1 thêm ứng viên → HR2 thấy ngay (Realtime ✅)
- HR2 không xóa/sửa được candidates của HR1 (RLS ✅)
- Candidates của HR khác được đánh dấu badge "HR khác" màu vàng trên UI

Nên cần đăng nhập ở 2 tab 2 tài khoản khác nhau để check RLS và Realtime

### Job Requirements — Dùng chung

`job_requirements` là tài sản chung của công ty, không phân theo HR:
- Tất cả HR đều xem được
- HR nào cũng tạo job mới được
- Chỉ người tạo mới sửa/xóa

### Lỗi đỏ trong VS Code (Edge Functions)

Các file trong `supabase/functions/` hiển thị lỗi đỏ TypeScript trong VS Code vì VS Code dùng TypeScript compiler của Node.js, không hiểu cú pháp Deno. Đây là **lỗi editor, không phải lỗi code** — deploy vẫn thành công và functions hoạt động bình thường trên Supabase Deno runtime.

---

## Kiến trúc tổng quan

```
Frontend (React/TS)
    │
    ├── Supabase Auth         → Đăng nhập / Đăng ký
    ├── Supabase Storage      → Upload CV (bucket: resumes)
    ├── Supabase Realtime     → Cập nhật realtime (1 channel duy nhất)
    │
    ├── Edge Function: add-candidate     → Thêm ứng viên + tính matching score
    ├── Edge Function: analytics         → Thống kê tổng hợp
    ├── Edge Function: search-candidates → Tìm kiếm + lọc + sắp xếp
    └── Edge Function: recommend         → Gợi ý top 3 ứng viên
```

## Checklist yêu cầu đề bài

| Yêu cầu | Trạng thái | Ghi chú |
|---|---|---|
| Supabase Auth | ✅ | Đăng ký / đăng nhập |
| Database + RLS | ✅ | candidates + job_requirements |
| Edge Function add-candidate | ✅ | Validate + normalize + matching score |
| Storage upload CV | ✅ | Bucket resumes, public URL |
| Realtime | ✅ | 1 channel, xử lý 3 event types riêng biệt |
| Lọc/tìm kiếm phức tạp | ✅ | Fuzzy 5 thuật toán + multi-field weighted |
| Edge Function analytics | ✅ | Tổng, tỷ lệ status, top 3 vị trí, 7 ngày |
| Upload song song (concurrency) | ✅ | Worker Pool Pattern, max 3, progress per-file |
| Cursor-based pagination | ✅ | Composite cursor (created_at, id) |
| Matching score | ✅ | Edge Function + preview realtime trên form |
| Recommendation algorithm | ✅ | Jaccard Similarity, top 3, có UI |
