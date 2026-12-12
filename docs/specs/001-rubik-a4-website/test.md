# Test: 001 — Trang web Rubik A4

- Đồng bộ với spec: CR-2

## Test tự động

- **Framework:** chưa có trong repo; thêm ở T2 vì đây là dự án mới (Vitest cho unit, Playwright cho E2E, Lighthouse CI cho hiệu năng).
- **Lệnh chạy:** `npm test` (Vitest) · `npm run test:e2e` (Playwright) · `npm run lhci` (Lighthouse CI)

| # | Test sẽ viết | Loại | AC |
|---|---|---|---|
| U-1 | Engine cube: chuỗi nước đi + chuỗi đảo → về trạng thái giải, cho 2x2–7x7 | Vitest | AC-19, AC-21 |
| U-2 | Parser ký hiệu WCA: R, U', 2R, Rw, x, y, z, M, E, S, chuỗi sai → báo lỗi | Vitest | AC-19 |
| U-3 | Xuất / nhập trạng thái dạng chuỗi (URL) giữ nguyên trạng thái | Vitest | AC-22 |
| U-4 | Kiểm chứng mọi thuật toán trong `content/` (T19) | Vitest | AC-17 |
| U-5 | Timer: ao5 / ao12 / ao100 với +2, DNF, 2 DNF trong ao5 | Vitest | AC-24 |
| U-6 | Solver: 100 trạng thái ngẫu nhiên đều giải đúng; trạng thái sai bị từ chối đúng lý do | Vitest | AC-26 |
| U-7 | `pickLinks(locale)` cho 18 ngôn ngữ | Vitest | AC-33 |
| U-8 | Fallback ngôn ngữ: thiếu bản dịch → bản `en` + cờ "chưa dịch" | Vitest | AC-9 |
| U-9 | `check-translations`: sửa file gốc → báo bản dịch lỗi thời | Vitest | AC-12 |
| E-1 | Trang gốc chuyển hướng theo ngôn ngữ trình duyệt (`ja` → `/ja/`, `sv` → `/en/`) | Playwright | AC-7 |
| E-2 | Đổi ngôn ngữ giữ đúng trang | Playwright | AC-8 |
| E-3 | Mỗi trang có `lang`, `hreflang` đủ 18 bản | Playwright | AC-10 |
| E-4 | Chụp ảnh trang chủ 2 theme × 2 khổ, so với ảnh chuẩn | Playwright | AC-3, AC-5, AC-13 |
| E-5 | Kéo trên 6 mặt ở 3 góc nhìn → đúng nước đi | Playwright | AC-19 |
| E-6 | Trang Video không tải iframe trước khi bấm | Playwright | AC-30 |
| E-7 | Link affiliate có `rel="sponsored nofollow noopener"` và `target="_blank"` | Playwright | AC-34 |
| E-8 | Không tồn tại chữ / route Login, Sign in, Đăng nhập (trừ bình luận giscus) | Playwright | AC-2 |
| L-1 | Lighthouse mobile ≥ 90 × 4 mục cho trang chủ và 1 bài viết | Lighthouse CI | AC-39 |

## Kiểm thử tự động — Bruno

Không áp dụng: trang web không có API riêng. Nếu phương án đếm online chọn C hoặc D (Cloudflare Worker), thêm Bruno collection cho Worker ở T37.

## Checklist test thủ công

### Hạ tầng

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| HT-1 | Push lên `main` → Actions xanh, trang mới xuất hiện trên GitHub Pages (AC-1) | ⬜ Chưa test | | |
| HT-2 | Kích thước thư mục `dist/` dưới 1 GB (AC-39) | ⬜ Chưa test | | |

### FE / UI — Chung

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| FE-1 | Duyệt mọi menu, footer: không thấy Login / Đăng ký (AC-2) | ⬜ Chưa test | | |
| FE-2 | Lần đầu vào trang, máy đang dùng chế độ tối → trang hiện theme tối (AC-3) | ⬜ Chưa test | | |
| FE-3 | Chọn theme sáng, tải lại trang → vẫn sáng, không nháy tối (AC-3) | ⬜ Chưa test | | |
| FE-4 | Kiểm tương phản chữ thường, chữ phụ, nút ở 2 theme bằng công cụ kiểm tra → đạt AA (AC-4) | ⬜ Chưa test | | |
| FE-5 | Xem trang chủ, Hướng dẫn, Chơi online, Mua sắm ở khổ 360px → không tràn ngang, bấm được mọi nút (AC-5) | ⬜ Chưa test | | |
| FE-6 | Trang chủ khớp mockup M1b (Giới trẻ) ở 2 theme, desktop và mobile, đủ các khối liệt kê trong AC-13 (AC-13) | ⬜ Chưa test | | Cần test lại (CR-2) |

### FE / UI — Đa ngôn ngữ

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| NN-1 | Bộ chọn ngôn ngữ có đủ 18 ngôn ngữ, mỗi ngôn ngữ mở đúng URL `/{mã}/` (AC-6) | ⬜ Chưa test | | |
| NN-2 | Trình duyệt đặt tiếng Nhật, vào trang gốc → `/ja/`; chọn tiếng Việt, quay lại trang gốc → `/vi/` (AC-7) | ⬜ Chưa test | | |
| NN-3 | Đang ở `/vi/guides/3x3/`, chọn Deutsch → `/de/guides/3x3/` (AC-8) | ⬜ Chưa test | | |
| NN-4 | Xem một bài chưa có bản tiếng Ba Lan ở `/pl/` → hiện bản tiếng Anh + thông báo bằng tiếng Ba Lan (AC-9) | ⬜ Chưa test | | |
| NN-5 | Xem mã nguồn một trang: có `lang` đúng và 18 thẻ `hreflang`; mở `sitemap` thấy đủ bản dịch (AC-10) | ⬜ Chưa test | | |
| NN-6 | Xem trang chủ bằng `zh-cn`, `zh-tw`, `ja`, `ko`, `hi`, `ta`, `th`, `vi` → không có ô vuông, dấu tiếng Việt đúng (AC-11) | ⬜ Chưa test | | |
| NN-7 | Sửa một câu trong bài tiếng Anh, chạy `check-translations` → báo các bản dịch lỗi thời (AC-12) | ⬜ Chưa test | | |

### FE / UI — Hướng dẫn

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| HD-1 | Danh sách hướng dẫn có 2x2, 3x3, 4x4, 5x5, Pyraminx, Megaminx, Skewb, Square-1, Ký hiệu; mở được từng trang (AC-14) | ⬜ Chưa test | | |
| HD-2 | 3x3 có LBL và CFOP; 2x2 có cơ bản và Ortega; 4x4, 5x5 có phần parity (AC-15) | ⬜ Chưa test | | |
| HD-3 | Dùng cube thật làm theo hướng dẫn 3x3 LBL từ trạng thái xáo trộn → giải được (AC-15, AC-17) | ⬜ Chưa test | | |
| HD-4 | Minh họa 3D: Phát, Dừng, tua từng bước tới / lui hoạt động đúng (AC-16) | ⬜ Chưa test | | |
| HD-5 | Đánh dấu "đã học" 3 bước, tải lại trang → vẫn còn; thanh tiến độ đúng (AC-18) | ⬜ Chưa test | | |

### FE / UI — Chơi online 3D

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| PL-1 | Chọn lần lượt 2x2 → 7x7, xoay bằng kéo chuột (AC-19) | ⬜ Chưa test | | |
| PL-2 | Trên điện thoại, vuốt để xoay mặt và xoay góc nhìn (AC-19) | ⬜ Chưa test | | |
| PL-3 | Gõ phím R, U, F', … → cube xoay đúng ký hiệu (AC-19) | ⬜ Chưa test | | |
| PL-4 | Scramble, Reset, Undo, Redo, toàn màn hình, đổi tốc độ đều chạy (AC-20) | ⬜ Chưa test | | |
| PL-5 | Xáo 1 nước rồi xoay ngược lại → hiện "Đã giải", thời gian, số bước (AC-21) | ⬜ Chưa test | | |
| PL-6 | Bấm Chia sẻ, mở link ở tab ẩn danh → đúng trạng thái (AC-22) | ⬜ Chưa test | | |
| PL-7 | Bật đồng hồ FPS của trình duyệt khi xoay liên tục 3x3 → từ 50 fps (AC-23) | ⬜ Chưa test | | |
| PL-8 | Tắt WebGL trong trình duyệt → hiện thông báo thân thiện, trang không trắng (AC-23) | ⬜ Chưa test | | |

### FE / UI — Công cụ

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| CC-1 | Timer: inspection đếm 15 giây, quá 15 giây → +2, quá 17 giây → DNF (AC-24) | ⬜ Chưa test | | |
| CC-2 | Timer: giải 12 lượt → ao5, ao12, best đúng; tải lại trang vẫn còn; xuất rồi nhập lại file → đủ dữ liệu (AC-24) | ⬜ Chưa test | | |
| CC-3 | Scramble sinh đúng cho 2x2–7x7, Pyraminx, Megaminx, Skewb, Square-1, có hình (AC-25) | ⬜ Chưa test | | |
| CC-4 | Solver: nhập màu một cube thật đã xáo → có lời giải, làm theo trên cube thật → giải xong (AC-26) | ⬜ Chưa test | | |
| CC-5 | Solver: nhập 10 ô trắng → báo lỗi số màu; lật 1 cạnh → báo trạng thái không hợp lệ (AC-26) | ⬜ Chưa test | | |
| CC-6 | Thư viện thuật toán: lọc OLL / PLL, mở trainer, đánh dấu đã thuộc (AC-27) | ⬜ Chưa test | | |

### Nội dung

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| ND-1 | Trang Giới thiệu có lịch sử, Ernő Rubik, các loại cube, kỷ lục (có nguồn, ngày cập nhật), speedcubing, link WCA (AC-28) | ⬜ Chưa test | | |
| ND-2 | Bài báo, Blog: danh sách, phân trang, tag, thời gian đọc, mở RSS `/vi/rss.xml` (AC-29) | ⬜ Chưa test | | |
| ND-3 | Video: chỉ thấy ảnh thumbnail, bấm mới phát; lọc theo chủ đề (AC-30) | ⬜ Chưa test | | |
| ND-4 | Ảnh: mở lightbox, chuyển ảnh bằng phím mũi tên, mỗi ảnh có nguồn và giấy phép (AC-31) | ⬜ Chưa test | | |
| ND-5 | Đếm đủ 10 bài báo, 10 blog, 20 video, 30 ảnh (AC-32) | ⬜ Chưa test | | |

### Mua sắm

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| MS-1 | Lọc theo loại và thương hiệu; "Xem tất cả nơi bán" hiện đủ link (AC-33) | ⬜ Chưa test | | |
| MS-2 | Ở `/vi/` link Shopee / Lazada / Tiki hiện trước; ở `/de/` Amazon.de hiện trước (AC-33) | ⬜ Chưa test | | |
| MS-3 | Bấm link → mở tab mới tới trang bên thứ 3; không có giỏ hàng / thanh toán (AC-33, AC-34) | ⬜ Chưa test | | |
| MS-4 | Có dòng công bố affiliate ở trang Mua sắm và footer (AC-34) | ⬜ Chưa test | | |

### Cộng đồng, tìm kiếm, PWA, pháp lý, hiệu năng

Lần test gần nhất: chưa test

| # | Mục kiểm thử | Kết quả | Thời gian | Ghi chú |
|---|---|---|---|---|
| KH-1 | Bình luận giscus hiện dưới bài, đọc được khi chưa đăng nhập GitHub, đổi theo theme (AC-35) | ⬜ Chưa test | | |
| KH-2 | Tìm "CFOP" ở `/vi/`, `/ja/`, `/th/` → có kết quả đúng ngôn ngữ (AC-36) | ⬜ Chưa test | | |
| KH-3 | Cài PWA, tắt mạng → mở được Chơi online và Timer (AC-37) | ⬜ Chưa test | | |
| KH-4 | Có Chính sách riêng tư, Điều khoản, Công bố affiliate, Liên hệ, 404 ở 18 ngôn ngữ; không có banner cookie khi không dùng dịch vụ đặt cookie (AC-38) | ⬜ Chưa test | | |
| KH-5 | Chạy Lighthouse mobile trang chủ và một bài viết → 4 mục từ 90 (AC-39) | ⬜ Chưa test | | |
| KH-6 | Bộ đếm online: mở 3 tab → số tăng 3; đóng tab → số giảm; tắt dịch vụ → bộ đếm ẩn (AC-40) | ⬜ Chưa test | | Chờ T36, T37 |
