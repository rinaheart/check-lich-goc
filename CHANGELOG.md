# Changelog

Tài liệu ghi nhận các cập nhật hướng người dùng của hệ thống **TdyClass — Lịch giảng HK2 2026–2027**.

---

## [1.2.0] - 2026-12-16

### ✨ Tính năng mới

- **Thêm giao diện cá nhân cho GV Hoang ([index-hoang.html](index-hoang.html))**:
  - Hỗ trợ kiểm tra và đề xuất lịch cho **TH NCKH (`DS 14E`, `DS 14F`)** ưu tiên hoàn tất sớm trước Thi HK2 `W32–33` & TTTN `W34–43`, và **Khoa học tự nhiên (Toán-Lý-Hóa-Sinh) (`ĐD 21M`, `21N`, `21O`, `21P`, 15h/nhóm)** xếp nối tiếp ngay sau khi hoàn tất `DS 14` (hoặc dời cuối khung `W39–42` trước GDQP `W43–44`).
  - Tự động bổ sung ánh xạ môn `KHTN` và quy tắc KHDT chuẩn cho `ĐD 21M–P` (`khdt_2026_2027.js`), giữ nguyên hoàn toàn cấu hình 4 GV mặc định trên `index.html`.

---

## [1.1.0] - 2026-12-16

### 🔒 Bảo mật & Riêng tư dữ liệu

- **Tách dữ liệu Demo công khai & dữ liệu thật riêng tư (`SEC-02`)**: Thay toàn bộ lịch thật mặc định trong repo bằng bộ dữ liệu Demo ẩn danh; lưu bản thật đã xóa metadata tác giả Excel vào `data/private/` (đưa vào `.gitignore`, không đẩy lên GitHub).
- **Cloudflare Workers Secret Gate (`worker/index.js`)**: Thêm endpoint `POST /api/private-data` xác thực khóa `PRIVATE_DATA_SECRET` theo chuẩn constant-time SHA-256 (`crypto.subtle.timingSafeEqual`) để nạp bộ dữ liệu thật từ Cloudflare KV trong phiên làm việc mà không lộ lên mã nguồn công khai.
- **Khóa chặt đầu vào & đầu ra (`SEC-01`, `SEC-03`, `SEC-05`, `SEC-06`)**: Kiểm định toàn bộ cấu trúc JSON nạp vào bằng `HK2Security.sanitizeBaseData()`, thoát đầy đủ 5 ký tự HTML (kể cả `'`), vô hiệu hóa CSV/Excel Formula Injection (`=`, `+`, `-`, `@`), giới hạn dung lượng upload (`15 MB` `.xlsx` / `5 MB` `.json`, tối đa 5 file), chặn file `.xls` cũ và dùng `Object.prototype.hasOwnProperty`.
- **HTTP Security Headers (`SEC-04`)**: Bổ sung `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy` và `Permissions-Policy` vào `vercel.json`, `_headers` và `worker/index.js`.

### ⚡ Hiệu năng & Kiến trúc Web App

- **Tách mô-đun theo trách nhiệm**: Tách `assets/js/security.js`, phần logic thuần `assets/js/engine.js` và bộ đọc/xuất Excel tải lười `assets/js/excel-io.js` + `assets/js/export-worker.js`.
- **Giảm mạnh tải khởi động (`PERF-01`, `PERF-02`)**: Nạp lười `exceljs.min.js` (~`948 KB`) và `hk2_template.js` khi cần upload/xuất Excel, bỏ trùng lặp `khdtCalendar`, nén danh sách `classBusy` sang chuỗi gọn, và đưa tác vụ xuất `.xlsx` vào Web Worker để không làm treo giao diện.
- **Render thông minh (`PERF-03`, `PERF-04`, `PERF-05`)**: Chỉ dựng DOM cho tab đang mở (`dirtyTabs`), chuyển Dark/Light mode tức thì không dựng lại bảng, tối ưu `Cache-Control` cho JS/CSS/fonts và giới hạn vòng lặp hoán đổi 3 chiều (`MAX_3WAY_EVALS = 40000`).

---

## [1.0.0] - 2026-12-15

### ✨ Tính năng mới

- **Kiến trúc Hybrid Zero-UI Python + Web SPA Vanilla JS**:
  - Kéo thả trực tiếp `01-LỊCH-GỐC.xlsx` và `04-Phân-giờ-YHCĐ_2026.08.18.xlsx` vào `RUN_XEPLICH.bat` (hoặc chạy không cần mở file) để tự động kiểm tra lịch và xuất Excel kèm dấu thời gian `_yyyyMMdd_HHmm`.
  - Phiên bản Web tĩnh chạy offline trực tiếp từ `file:///` không cần build server hay `node_modules`, nhúng sẵn dữ liệu mẫu để bấm **Xuất Excel** ngay lập tức.
- **Hai chế độ giao diện đồng bộ chuẩn Swiss Academic Wayfinding**:
  - [index.html](index.html): Chế độ điều phối chung cho cả **4 giảng viên (`Duy`, `Hòa`, `Lài`, `Nhàn`)** với thanh lọc nhanh theo GV, đổi lớp cùng môn 2–4 GV, lưới lịch, thống kê và xử lý xung đột.
  - [index-duy.html](index-duy.html): Chế độ tối ưu cá nhân cho **GV Duy** với bảng **9 mức ưu tiên (`1 ⟶ 9`)**, hành lang tuần `W19–W44`, và kiểm tra điều kiện TTCĐ trực tiếp.
- **Chuẩn hóa KHDT gốc PĐT (`03-KHDT-2026-2027.xlsx`, sheet `26-27`)**:
  - Tự động loại các tuần bị chặn theo kế hoạch đào tạo toàn trường: **Nghỉ Tết (`W23–25`)**, **Thi HK1 (`W20–22` năm 1–2)**, **Thi HK2 (`W32–33` năm 3 / `W45–47` năm 1–2)**, **TTTN (`W34–43`)**, Lễ tốt nghiệp (`W48`).
  - Chặn đúng buổi thực tập bệnh viện / TTCĐ của các lớp khóa cũ (`ĐD 19A–G`, `HS 13`) và hiển thị bảng tham khảo riêng cho khóa dưới (`ĐD 20A–N`, `HS 14`).
- **Bộ tối ưu 9 mức ưu tiên & lớp ngoài giờ (`DS 14A`, `DS 15A`)**:
  - Tách riêng luật lớp ngoài giờ (`T2–T6 TỐI` và cả ngày `T7`, `CN`; không phụ thuộc công tắc `T7/CN` của lớp hành chính) kèm màu Xanh lam nhạt (`#B8D8FF` Excel) / Teal (Web) và nhãn `Ngoài giờ`.
  - Lớp `HS 13` (`QLHS & CSSKSSCĐ`) tự chọn 4 buổi sau hợp lệ nhất trước hạn `W30`; `DS 15B/C/D` tự mở từ `W32` ngay sau TTCĐ (dư `W44` trước thi HK2); lớp ngoài giờ `DS 14A/15A` không né TTCĐ, ưu tiên buổi ngày `4h`, xếp tuần nhẹ và tránh dạy 3 ca/ngày (`Sáng + Chiều + Tối`); hỗ trợ né tuần `W22` sát Tết theo thứ tự `T7 ⟶ Chiều T6 ⟶ Sáng T6`.
- **Thống kê lịch giảng dạng text (1-click Copy)**:
  - Tự động tổng hợp danh sách lịch theo thứ tự khối `ĐD 19 ⟶ HS 13 ⟶ DS 14 ⟶ DS 15`, tách dòng theo từng giai đoạn đổi lịch và ghi rõ số buổi tối (`3h`) / buổi ngày (`4h`) cho lớp ngoài giờ.
- **Xuất Excel 2 chế độ & Sao chép cài đặt**:
  - Cho phép xuất theo **Tùy chọn App** (kèm sheet `GoiY_SetLich`, `DoiLop_GV`) hoặc theo **Lịch gốc (input)**, tạo sheet riêng từng GV (`Lich_<GV>`), `ThongKe_4GV` (kèm bảng TTCĐ tham khảo) và `XungDot_4GV` (kèm cột `Đề xuất`).
  - Hỗ trợ **Sao chép / Dán cài đặt (JSON)** để chuyển cấu hình nhanh giữa các máy.

### 🔧 Cải tiến

- **Hợp nhất giao diện**: Dùng chung một stylesheet [assets/css/style.css](assets/css/style.css) cho cả `index.html` và `index-duy.html`; loại bỏ giao diện Hallmark dư thừa và chuyển tài liệu thiết kế nội bộ vào `docs/`.
- **Điều hướng tiện lợi**: Giữ cố định thanh tiêu đề, dải KPI và dòng tiêu đề bảng (`Buổi · Thứ 2–CN`) khi cuộn; thêm liên kết chuyển nhanh giữa chế độ **4 GV** và **GV Duy**; hỗ trợ Dark Mode, 5 bảng màu dịu mắt đạt chuẩn WCAG AA, phím tắt `←` / `→` đổi tuần, `Home` về toàn kỳ và `Esc` đóng/mở cài đặt.

### 🐛 Sửa lỗi

- Tự động sửa lỗi gõ tuần trong dữ liệu nguồn (`Tuần 36-33 ⟶ 26-33`) và giải phẳng `1.093` ô gộp khi đọc Excel.
- Sửa logic đếm tuần TTCĐ chỉ tính **Thứ 2–Thứ 6 (Sáng/Chiều)**, không đưa buổi tối, Thứ 7, CN hoặc tuần TTCĐ vào điều kiện báo trùng lịch giảng.
- Sửa phím `Esc` hoạt động hai chiều (đóng và mở bảng cài đặt) và chuẩn hóa thứ tự sắp xếp khối lớp (`ĐD 19 ⟶ HS 13 ⟶ DS 14 ⟶ DS 15`).
