# TdyClass Web — Lịch giảng HK2 2026–2027 (Static Vanilla JS + Cloudflare Workers)

Ứng dụng Web tĩnh thuần **HTML + CSS + Vanilla JS** (0 build, 0 `node_modules`) hỗ trợ đối soát lịch giảng 4 GV, tối ưu 9 mức ưu tiên cho GV Duy, kiểm tra KHDT/TTCĐ và xuất file Excel `.xlsx` tô màu trực tiếp trên trình duyệt (chạy trong Web Worker khi mở qua HTTP/HTTPS).

Repo công khai mặc định chỉ chứa **dữ liệu mẫu ẩn danh (Demo)**. Khi sử dụng thực tế, bạn kéo thả trực tiếp các file `.xlsx` thật vào trang (xử lý 100% ở trình duyệt, không gửi đi đâu) hoặc mở khóa bộ dữ liệu riêng được bảo vệ bằng **Cloudflare Workers Secret + KV**.

## Chạy cục bộ (Offline / HTTP)

- [index.html](index.html): Phiên bản dùng chung cho **4 giảng viên (`Duy`, `Hòa`, `Lài`, `Nhàn`)**.
- [index-duy.html](index-duy.html): Phiên bản cá nhân cho **GV Duy** với bảng **9 mức ưu tiên (`1 ⟶ 9`)**.
- [index-hoang.html](index-hoang.html): Phiên bản cá nhân cho **GV Hoang** với thứ tự ưu tiên **TH NCKH (`DS 14E, 14F`)** trước TTTN và **KHTN (`ĐD 21M–P`, 15h/nhóm)** nối tiếp sau DS 14.

## Cấu trúc thư mục

```text
.
├── index.html                    # Trang chính 4 GV (Swiss Academic Wayfinding)
├── index-duy.html                # Bản cá nhân GV Duy (9 mức ưu tiên)
├── index-hoang.html              # Bản cá nhân GV Hoang (DS 14E/F & KHTN ĐD 21M-P)
├── favicon.svg                   # Biểu tượng ứng dụng
├── _headers                      # HTTP security & caching headers (Cloudflare Pages)
├── vercel.json                   # Security headers (CSP/XFO/nosniff) & Cache-Control
├── wrangler.jsonc                # Cấu hình Cloudflare Workers Static Assets + KV Gate
├── .nojekyll                     # Tắt Jekyll khi deploy GitHub Pages
├── worker/
│   └── index.js                  # Cloudflare Worker (/api/private-data + headers + chặn private/)
├── assets/
│   ├── css/style.css             # Stylesheet hợp nhất (Light/Dark Mode + Mobile)
│   ├── js/security.js            # Escaping XSS, chống CSV Formula Injection, sanitize JSON, loader
│   ├── js/engine.js              # Logic thuần: KHDT, TTCĐ, tối ưu 9 tầng & đổi lớp GV
│   ├── js/excel-io.js            # Lazy-loaded ExcelJS reader & colored workbook exporter
│   ├── js/export-worker.js       # Web Worker xuất Excel không khóa giao diện chính
│   ├── js/app.js                 # Bộ điều khiển giao diện, lazy tab render & secret unlock
│   └── vendor/exceljs.min.js     # ExcelJS đóng gói offline (nạp lười khi cần)
└── data/
    ├── rules.js                  # Quy tắc ánh xạ & cấu hình
    ├── khdt_2026_2027.js         # Lịch KHDT Demo công khai
    ├── hk2_data.js               # Dữ liệu lịch Demo công khai (isDemo: true)
    ├── hk2_template.js           # Template Demo_LichGoc_HK2.xlsx (base64, nạp lười)
    └── private/                  # (Git-ignored) Dữ liệu thật dùng test local & đẩy lên KV
```

## Deploy nhanh

- **Vercel / Cloudflare Pages**: Framework `Other`, Build Command trống, Output Directory `.` (đã có `vercel.json` và `_headers`).
- **GitHub Pages**: Chọn nhánh `main`, thư mục `/`.
- **Cloudflare Workers + Secret Gate (khuyên dùng nếu muốn mở khóa dữ liệu gốc online)**:
  1. Tạo KV namespace và lấy ID gắn vào `wrangler.jsonc`:
     ```bash
     npx wrangler kv namespace create PRIVATE_DATA_KV
     ```
  2. Đẩy bundle dữ liệu gốc nội bộ (`data/private/private_bundle.json`, file này nằm trong `.gitignore`) lên KV:
     ```bash
     npx wrangler kv key put --binding=PRIVATE_DATA_KV hk2_private_bundle --path=data/private/private_bundle.json --remote
     ```
  3. Đặt khóa bí mật và deploy:
     ```bash
     npx wrangler secret put PRIVATE_DATA_SECRET
     npx wrangler deploy
     ```
  4. Mở trang web ⟶ **Cài đặt ⟶ 1. File nguồn ⟶ Mở khóa dữ liệu gốc** và nhập secret vừa tạo (dữ liệu chỉ nạp vào RAM phiên hiện tại, không lưu lên `localStorage`).

## Tính năng & Bảo mật

- Kéo thả file `01-LỊCH-GỐC.xlsx`, `04-Phân-giờ.xlsx`, `03-KHDT-2026-2027.xlsx` (tối đa 15 MB) hoặc `.json` đã kiểm định schema (tối đa 5 MB).
- Bấm **Xuất Excel** để tải file `.xlsx` theo chế độ **Tùy chọn App** hoặc **Lịch gốc (input)**, giữ chuẩn màu 4 GV, màu riêng lớp ngoài giờ (`DS 14A`, `DS 15A`), đỏ trùng lịch + sheet riêng từng GV, kèm bảo vệ chống Formula Injection trên mọi ô `.csv`/`.xlsx`.
- Sao chép nhanh danh sách lịch giảng dạng text (`ĐD 19 ⟶ HS 13 ⟶ DS 14 ⟶ DS 15`) và cấu hình JSON giữa các máy; phím tắt `←` / `→` / `Home` / `Esc`.
