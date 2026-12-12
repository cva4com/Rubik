# Spec: 001 — Trang web Rubik A4

- Trạng thái: Đang lập (chờ người dùng review)
- Cập nhật gần nhất: CR-2 · 2026-12-12 14:20 (thêm mockup M2–M12) · Model: Opus 5.5

## Mục tiêu

Xây trang web tĩnh **Rubik A4** chạy trên GitHub Pages, nơi mọi người học giải Rubik, chơi Rubik 3D ngay trên trình duyệt, đọc bài viết, xem video, ảnh về Rubik và tìm chỗ mua cube, bằng 18 ngôn ngữ, không cần đăng nhập.

## Phạm vi

- **Bao gồm:**
  - Hướng dẫn giải: 2x2, 3x3, 4x4, 5x5, Pyraminx, Megaminx, Skewb, Square-1, trang ký hiệu.
  - Chơi Rubik online 3D (2x2 đến 7x7).
  - Công cụ: Speed Timer, Scramble, Solver 3x3, Thư viện thuật toán và trainer.
  - Giới thiệu về Rubik (lịch sử, loại cube, kỷ lục, speedcubing, giải đấu).
  - Bài báo, Blog, Video (nhúng YouTube), Thư viện ảnh.
  - Mua sắm: danh sách sản phẩm, link tới bên thứ 3.
  - Theme sáng / tối, 18 ngôn ngữ, tìm kiếm, PWA, SEO, trang pháp lý.
  - Bình luận / diễn đàn qua GitHub Discussions.
  - Đếm số người online: so sánh phương án trong plan, người dùng chốt rồi mới làm.
- **Ngoài phạm vi:**
  - Login, đăng ký, tài khoản người dùng.
  - Thi đấu PVP 1v1, Giải đấu online, Bảng xếp hạng toàn cầu (cần máy chủ và tài khoản). Thành tích chỉ lưu trên máy người dùng.
  - Giỏ hàng, thanh toán trên trang.
  - Ứng dụng di động riêng (chỉ có PWA).

## Ngôn ngữ (18)

16 quốc gia trong yêu cầu dùng 10 ngôn ngữ, người dùng chọn thêm 8 ngôn ngữ.

| Mã | Ngôn ngữ | Lý do |
|---|---|---|
| `en` | English | Mỹ, Anh, Úc, Canada, New Zealand, Singapore, Ấn Độ |
| `zh-cn` | 简体中文 | Trung Quốc, Singapore |
| `pl` | Polski | Ba Lan |
| `ru` | Русский | Nga |
| `ko` | 한국어 | Hàn Quốc |
| `ja` | 日本語 | Nhật Bản |
| `pt-br` | Português (Brasil) | Brazil |
| `fr` | Français | Pháp, Canada |
| `de` | Deutsch | Đức |
| `vi` | Tiếng Việt | Việt Nam |
| `hi` | हिन्दी | Ấn Độ (chọn thêm) |
| `zh-tw` | 繁體中文 | Đài Loan, Hồng Kông (chọn thêm) |
| `ms` | Bahasa Melayu | Singapore, Malaysia (chọn thêm) |
| `ta` | தமிழ் | Singapore, Ấn Độ (chọn thêm) |
| `es` | Español | chọn thêm |
| `it` | Italiano | chọn thêm |
| `id` | Bahasa Indonesia | chọn thêm |
| `th` | ไทย | chọn thêm |

## Yêu cầu và tiêu chí nghiệm thu

### Nền tảng, theme, giao diện chung

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-1 | Push lên nhánh `main` → GitHub Actions build Astro và deploy lên GitHub Pages thành công, không cần máy chủ riêng | Hạ tầng | CR-1 |
| AC-2 | Không có nút, form hay trang Login / Đăng ký ở bất kỳ đâu | FE | CR-1 |
| AC-3 | Theme mặc định theo hệ điều hành; nút chuyển sáng / tối ở header; lựa chọn được nhớ trên máy; tải trang không bị nháy sai theme | FE | CR-1 |
| AC-4 | Chữ và thành phần chính đạt tương phản WCAG AA ở cả hai theme | FE | CR-1 |
| AC-5 | Mọi trang hiển thị đúng ở desktop, tablet, mobile (chiều rộng từ 360px) | FE | CR-1 |
| AC-13 | Trang chủ theo phong cách **Giới trẻ** (mockup M1b), có: hero, khối Chơi online, Timer, Kỷ lục, Học giải, Video, Công cụ, Cộng đồng, Đọc gì hôm nay (Bài báo / Blog / Ảnh), Mua sắm, Giới thiệu về Rubik, footer | FE | CR-2 |

### Đa ngôn ngữ

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-6 | Có đủ 18 ngôn ngữ ở bảng trên; URL dạng `/{mã}/...` (ví dụ `/vi/guides/3x3/`) | FE | CR-1 |
| AC-7 | Vào trang gốc lần đầu → chuyển tới ngôn ngữ của trình duyệt nếu có trong 18 ngôn ngữ, không có thì `en`; bộ chọn ngôn ngữ ở header; lựa chọn được nhớ | FE | CR-1 |
| AC-8 | Đổi ngôn ngữ → ở lại đúng trang tương ứng của ngôn ngữ mới | FE | CR-1 |
| AC-9 | Mọi chuỗi giao diện có đủ 18 bản; nội dung chưa có bản dịch thì hiện bản tiếng Anh kèm dòng thông báo "chưa được dịch" bằng ngôn ngữ đang chọn | FE | CR-1 |
| AC-10 | Mỗi trang có thuộc tính `lang`, thẻ `hreflang` tới mọi bản dịch, sitemap liệt kê mọi bản dịch | FE | CR-1 |
| AC-11 | Chữ Trung, Nhật, Hàn, Hindi, Tamil, Thái, tiếng Việt có dấu hiển thị đúng, không ô vuông | FE | CR-1 |
| AC-12 | Có quy trình AI dịch: nội dung gốc đổi → bản dịch bị đánh dấu "cần dịch lại"; có bảng thuật ngữ Rubik thống nhất cho 18 ngôn ngữ | Nội dung | CR-1 |

### Hướng dẫn giải

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-14 | Có trang hướng dẫn cho 2x2, 3x3, 4x4, 5x5, Pyraminx, Megaminx, Skewb, Square-1 và trang ký hiệu (notation) | FE, Nội dung | CR-1 |
| AC-15 | 3x3 có phương pháp cơ bản (LBL) và CFOP; 2x2 có cơ bản và Ortega; 4x4, 5x5 có phương pháp reduction và xử lý parity | Nội dung | CR-1 |
| AC-16 | Mỗi thuật toán có minh họa 3D động: phát, dừng, tua từng bước | FE | CR-1 |
| AC-17 | Mọi thuật toán trong hướng dẫn và thư viện được test tự động: áp dụng lên trạng thái đầu cho ra đúng trạng thái kỳ vọng | Nội dung, Test | CR-1 |
| AC-18 | Người học đánh dấu được bước đã học; tiến độ lưu trên máy, không cần tài khoản | FE | CR-1 |

### Chơi Rubik online 3D

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-19 | Chọn cube 2x2 đến 7x7; xoay mặt bằng kéo chuột, vuốt cảm ứng, và phím theo ký hiệu WCA | FE | CR-1 |
| AC-20 | Có Scramble, Reset, Undo / Redo, xoay góc nhìn, toàn màn hình, chỉnh tốc độ xoay | FE | CR-1 |
| AC-21 | Giải xong → tự nhận biết, hiện thời gian và số bước | FE | CR-1 |
| AC-22 | Nút Chia sẻ tạo URL; mở URL đó → cube hiện đúng trạng thái đã chia sẻ | FE | CR-1 |
| AC-23 | Đạt từ 50 fps trên máy tầm trung với 3x3; trình duyệt không có WebGL → hiện thông báo thân thiện, không trắng trang | FE | CR-1 |

### Công cụ

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-24 | Speed Timer: inspection 15 giây theo luật WCA, +2 / DNF, ao5 / ao12 / ao100, best; lưu trên máy; xuất và nhập file | FE | CR-1 |
| AC-25 | Scramble theo chuẩn WCA cho 2x2–7x7, Pyraminx, Megaminx, Skewb, Square-1 | FE | CR-1 |
| AC-26 | Solver 3x3: nhập màu từng ô, báo lỗi nếu trạng thái không hợp lệ, trả lời giải trong vài giây và phát lại trên mô hình 3D | FE | CR-1 |
| AC-27 | Thư viện thuật toán (OLL, PLL, F2L, 2x2 CLL…) có lọc, hình minh họa và chế độ luyện tập | FE, Nội dung | CR-1 |

### Giới thiệu về Rubik

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-28 | Trang Giới thiệu có: lịch sử, tác giả Ernő Rubik, các loại cube, kỷ lục WCA (ghi nguồn và ngày cập nhật), speedcubing, giải đấu (dẫn tới WCA) | Nội dung | CR-1 |

### Bài báo, Blog, Video, Ảnh

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-29 | Bài báo và Blog có trang danh sách, chi tiết, tag, phân trang, thời gian đọc, RSS riêng từng ngôn ngữ | FE | CR-1 |
| AC-30 | Video nhúng YouTube chế độ bảo mật (youtube-nocookie), chỉ tải player khi người xem bấm; lọc theo chủ đề | FE | CR-1 |
| AC-31 | Thư viện ảnh có lightbox, ảnh tối ưu (AVIF / WebP); mỗi ảnh ghi nguồn và giấy phép | FE | CR-1 |
| AC-32 | Nội dung khởi đầu: từ 10 bài báo, 10 bài blog, 20 video, 30 ảnh; bài do AI viết mới, không chép nguyên văn | Nội dung | CR-1 |

### Mua sắm

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-33 | Trang Mua sắm liệt kê sản phẩm, lọc theo loại và thương hiệu; mỗi sản phẩm có link tới Amazon, AliExpress / Temu, Shopee / Lazada / Tiki, shop chuyên Rubik (khi có); link phù hợp khu vực của ngôn ngữ đang chọn hiện trước; không thanh toán trên trang | FE, Nội dung | CR-1 |
| AC-34 | Có công bố affiliate ở trang Mua sắm và footer; link affiliate có `rel="sponsored nofollow noopener"` và mở tab mới | FE | CR-1 |

### Cộng đồng, tìm kiếm, PWA, pháp lý, hiệu năng

| Mã | Tiêu chí nghiệm thu | Phần | CR |
|---|---|---|---|
| AC-35 | Bài viết có khu bình luận qua GitHub Discussions (giscus); trang Cộng đồng dẫn tới Discussions; đọc không cần đăng nhập | FE | CR-1 |
| AC-36 | Ô tìm kiếm ở header tìm trong hướng dẫn, bài viết, video của ngôn ngữ đang chọn | FE | CR-1 |
| AC-37 | Trang cài được như ứng dụng (PWA); Chơi online và Timer dùng được khi mất mạng | FE | CR-1 |
| AC-38 | Có trang Chính sách riêng tư, Điều khoản, Công bố affiliate, Liên hệ, 404 bằng 18 ngôn ngữ; chỉ hiện banner đồng ý cookie khi có dịch vụ đặt cookie | FE, Nội dung | CR-1 |
| AC-39 | Lighthouse (mobile) từ 90 điểm ở cả 4 mục cho trang chủ và một trang bài viết; site build ra nhỏ hơn 1 GB | FE, Hạ tầng | CR-1 |
| AC-40 | Bộ đếm online: phương án được người dùng chốt từ bảng so sánh trong `plan.md`; sau khi làm, header hiện số người đang online, tự ẩn khi dịch vụ lỗi hoặc vượt giới hạn | FE, Hạ tầng | CR-1 |

## Giả định

- Nội dung gốc viết bằng **tiếng Anh**; AI dịch ra 17 ngôn ngữ còn lại. Bản tiếng Việt được bạn đọc duyệt trước khi đăng.
- Tiếng Anh dùng một bản chung cho Mỹ, Anh, Úc, Canada, New Zealand, Singapore, Ấn Độ; tiếng Pháp một bản cho Pháp và Canada. Không tách `en-GB` / `fr-CA`.
- Đường dẫn URL (slug) dùng tiếng Anh cho mọi ngôn ngữ, chỉ khác phần `/{mã}/`.
- Địa chỉ ban đầu: `https://<tên-tài-khoản>.github.io/Rubik/`. Tên miền riêng làm sau (đã tính trong cấu hình `base`).
- Phong cách duy nhất cho toàn trang: **Giới trẻ** (M1b) — bento grid, chữ lớn đậm, màu nhấn xanh chanh / hồng / tím; theme tối nền gần đen với hiệu ứng neon, theme sáng nền kem với viền đen và bóng đổ cứng (neo-brutalist). Không có bộ chọn phong cách.
- Bộ đếm online, nếu dùng dịch vụ bên ngoài, là phần duy nhất không nằm trên GitHub Pages.
- Analytics (nếu dùng) chọn loại không đặt cookie; là tùy chọn, không bắt buộc.
- Trang Mua sắm là một mục phụ của trang web nội dung. GitHub Pages không cho phép dùng làm site chủ yếu để bán hàng, nên trang web không được biến thành site thương mại điện tử.
- Hình 3D, ảnh minh họa cube tự tạo hoặc lấy từ nguồn có giấy phép mở (Wikimedia Commons, Unsplash), ghi nguồn; không dùng logo, ảnh có bản quyền của thương hiệu "Rubik's".
- Kỷ lục WCA ghi kèm ngày cập nhật và cập nhật thủ công định kỳ.

## Mockup

- Trạng thái: ✅ Đã duyệt M1b 2026-12-12 12:41 (người dùng chọn "Chỉ dùng M1b") · ✅ Đã duyệt M2–M12 2026-12-12 14:25
- Thư mục: `docs/mockups/`
- Tham khảo: `mockup/Rubik World Homepage Showcase.png`, `mockup/Gemini_Generated_Image_jp9mp8jp9mp8jp9m.png`

### M1b. Trang chủ — phong cách Giới trẻ (mới, đã chọn)

| Theme tối | Theme sáng |
|---|---|
| ![Trang chủ – tối](../../mockups/001-rubik-a4-website-mockup-01b-trang-chu-gioi-tre-toi.png) | ![Trang chủ – sáng](../../mockups/001-rubik-a4-website-mockup-01b-trang-chu-gioi-tre-sang.png) |

Mobile: [Tối](../../mockups/001-rubik-a4-website-mockup-01b-trang-chu-gioi-tre-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-01b-trang-chu-gioi-tre-sang-mobile.png)

[🔍 Xem mockup chi tiết (HTML)](../../mockups/001-rubik-a4-website-mockup-01b-trang-chu-gioi-tre.html) — có nút đổi theme.

### Phương án không chọn (giữ để tham khảo)

- M1 — Chuẩn: [HTML](../../mockups/001-rubik-a4-website-mockup-01-trang-chu.html) · [Tối](../../mockups/001-rubik-a4-website-mockup-01-trang-chu-toi.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-01-trang-chu-sang.png)
- M1c — Trẻ em: [HTML](../../mockups/001-rubik-a4-website-mockup-01c-trang-chu-tre-em.html) · [Tối](../../mockups/001-rubik-a4-website-mockup-01c-trang-chu-tre-em-toi.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-01c-trang-chu-tre-em-sang.png)

### M2 – M12. Các màn hình còn lại (mới, ✅ đã duyệt 2026-12-12 14:25)

Vẽ ở T4, T5 (2026-12-12, Opus 5.5) theo phong cách M1b, dùng cùng token màu / chữ với `src/styles/tokens.css` (T6). Mỗi file HTML có nút đổi theme và chọn trạng thái ở góc dưới phải. Ảnh PNG nén 256 màu.

| Mã | Màn hình | Tối | Sáng | Mobile | Trạng thái khác | HTML |
|---|---|---|---|---|---|---|
| M2 | Danh sách hướng dẫn | [Tối](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-sang-mobile.png) | [Không có kết quả](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-rong-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-02-huong-dan.html) |
| M3 | Hướng dẫn chi tiết (bước, minh họa 3D, đánh dấu đã học, bình luận) | [Tối](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-sang-mobile.png) | [Bản dịch máy](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-ban-dich-may-toi.png) · [Chưa dịch](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet-chua-dich-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-03-huong-dan-chi-tiet.html) |
| M4 | Chơi online 3D | [Tối](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-sang-mobile.png) | [Đã giải](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-da-giai-toi.png) · [Đã chia sẻ](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-chia-se-toi.png) · [Không có WebGL](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-khong-webgl-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-04-choi-3d.html) |
| M5 | Speed Timer | [Tối](../../mockups/001-rubik-a4-website-mockup-05-timer-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-05-timer-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-05-timer-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-05-timer-sang-mobile.png) | [Quan sát 15 giây](../../mockups/001-rubik-a4-website-mockup-05-timer-quan-sat-toi.png) · [Đang chạy](../../mockups/001-rubik-a4-website-mockup-05-timer-dang-chay-toi.png) · [Chưa có lượt](../../mockups/001-rubik-a4-website-mockup-05-timer-rong-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-05-timer.html) |
| M6 | Solver 3x3 | [Tối](../../mockups/001-rubik-a4-website-mockup-06-solver-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-06-solver-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-06-solver-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-06-solver-sang-mobile.png) | [Lỗi trạng thái](../../mockups/001-rubik-a4-website-mockup-06-solver-loi-toi.png) · [Đang giải](../../mockups/001-rubik-a4-website-mockup-06-solver-dang-giai-toi.png) · [Có lời giải](../../mockups/001-rubik-a4-website-mockup-06-solver-co-loi-giai-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-06-solver.html) |
| M7 | Thư viện thuật toán và trainer | [Tối](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan-sang-mobile.png) | [Trainer](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan-trainer-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-07-thuat-toan.html) |
| M8 | Giới thiệu về Rubik | [Tối](../../mockups/001-rubik-a4-website-mockup-08-gioi-thieu-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-08-gioi-thieu-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-08-gioi-thieu-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-08-gioi-thieu-sang-mobile.png) | — | [HTML](../../mockups/001-rubik-a4-website-mockup-08-gioi-thieu.html) |
| M9 | Bài báo / Blog | [Tối](../../mockups/001-rubik-a4-website-mockup-09-bai-viet-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-09-bai-viet-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-09-bai-viet-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-09-bai-viet-sang-mobile.png) | [Chi tiết bài](../../mockups/001-rubik-a4-website-mockup-09-bai-viet-chi-tiet-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-09-bai-viet.html) |
| M10 | Video và Thư viện ảnh | [Tối](../../mockups/001-rubik-a4-website-mockup-10-video-anh-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-10-video-anh-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-10-video-anh-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-10-video-anh-sang-mobile.png) | [Ảnh](../../mockups/001-rubik-a4-website-mockup-10-video-anh-anh-toi.png) · [Xem ảnh (lightbox)](../../mockups/001-rubik-a4-website-mockup-10-video-anh-xem-anh-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-10-video-anh.html) |
| M11 | Mua sắm | [Tối](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-sang-mobile.png) | [Tất cả nơi bán](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-noi-ban-toi.png) · [Không có kết quả](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-rong-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-11-mua-sam.html) |
| M12 | 404, Liên hệ, Chính sách riêng tư | [Tối](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-toi.png) | [Sáng](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-sang.png) | [Tối](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-toi-mobile.png) · [Sáng](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-sang-mobile.png) | [Liên hệ](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-lien-he-toi.png) · [Riêng tư](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly-rieng-tu-toi.png) | [HTML](../../mockups/001-rubik-a4-website-mockup-12-404-lien-he-phap-ly.html) |

Xem nhanh:

| M4 Chơi 3D | M5 Timer |
|---|---|
| ![M4](../../mockups/001-rubik-a4-website-mockup-04-choi-3d-toi.png) | ![M5](../../mockups/001-rubik-a4-website-mockup-05-timer-toi.png) |

| M2 Hướng dẫn | M11 Mua sắm |
|---|---|
| ![M2](../../mockups/001-rubik-a4-website-mockup-02-huong-dan-sang.png) | ![M11](../../mockups/001-rubik-a4-website-mockup-11-mua-sam-sang.png) |
