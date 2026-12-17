# Thiệp Cưới Online (Multi-Couple + Trang Quản Lý Riêng)

Ứng dụng tạo & quản lý thiệp cưới online cho nhiều cặp đôi, chạy hoàn toàn không cần máy chủ riêng (Serverless) với **GitHub + Cloudflare Pages + Supabase (miễn phí)**.

## Tính năng chính
- **Trang xem thiệp công khai (`/` hoặc `/<slug>`):**
  - Ảnh bìa Hero, đồng hồ đếm ngược, thông tin cô dâu chú rể & gia đình hai bên.
  - Câu chuyện tình yêu, lịch trình & nhúng **Google Maps** chỉ đường trực tiếp.
  - Album ảnh cưới có phóng to (Lightbox), hộp mừng cưới kèm mã QR & nút copy STK.
  - Form xác nhận tham dự (RSVP) & Sổ lưu bút lời chúc.
  - Nhạc nền tự động phát khi chạm màn hình + hiệu ứng cánh hoa/trái tim rơi.
- **Trang quản lý tách riêng (`/admin`):**
  - Tạo, nhân bản, chỉnh sửa, ẩn/hiện, xóa thiệp cho nhiều cặp đôi với đường dẫn riêng (`/<slug>`).
  - Tải ảnh trực tiếp (tự động nén ảnh nhẹ trên trình duyệt), sắp xếp album.
  - Chỉnh bản đồ bằng tọa độ, địa chỉ hoặc dán thẻ `<iframe>` Google Maps.
  - Chọn nhạc nền có sẵn hoặc tải file `.mp3` riêng.
  - Xem thống kê khách tham dự & xuất danh sách Excel (CSV).

---

## 1. Chạy thử ngay trên máy (Chế độ Demo Local)
```bash
npm install
npm run dev
```
- Xem thiệp: `http://localhost:5173/`
- Trang quản lý: `http://localhost:5173/admin`

> Khi chưa cấu hình `.env`, dữ liệu sẽ lưu tạm trên `localStorage` của trình duyệt để bạn dùng thử ngay.

---

## 2. Cấu hình Supabase miễn phí (để lưu ảnh & dữ liệu online)
1. Đăng ký tài khoản miễn phí tại [supabase.com](https://supabase.com) và tạo 1 Project mới.
2. Vào **SQL Editor** -> dán toàn bộ nội dung file `supabase/schema.sql` và bấm **Run** (lệnh này tự tạo bảng `weddings`, `rsvps`, phân quyền RLS và bucket lưu ảnh `wedding-assets`).
3. Vào **Authentication -> Users -> Add user -> Create new user** để tạo tài khoản Admin (email + mật khẩu dùng để đăng nhập `/admin`).
4. Vào **Project Settings -> API**, copy **Project URL** và **anon public key**.
5. Tạo file `.env` ở thư mục gốc (hoặc điền lên Cloudflare Pages):
   ```env
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

---

## 3. Đưa lên GitHub & Cloudflare Pages
1. Khởi tạo Git và đẩy lên repo của bạn:
   ```bash
   git init
   git add .
   git commit -m "Initial wedding invitation platform"
   git branch -M main
   git remote add origin https://github.com/khoaitran-hccd/TRANG_CA_NHAN.git
   git push -u origin main
   ```
2. Đăng nhập [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Workers & Pages -> Create -> Pages -> Connect to Git**.
3. Chọn repo `TRANG_CA_NHAN`, cấu hình Build:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Trong mục **Environment variables**, thêm `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` (cho cả Production & Preview).
5. Bấm **Save and Deploy**. File `public/_redirects` đã được cấu hình sẵn để mọi đường dẫn `/admin` hay `/minh-lan` hoạt động mượt mà trên Cloudflare Pages.
