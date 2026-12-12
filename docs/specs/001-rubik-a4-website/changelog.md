# Changelog: 001 — Trang web Rubik A4

## CR-2 · 2026-12-12 12:41 · Model: Opus 5.5
- **Loại:** Đổi hành vi (phong cách giao diện)

### Prompt

Trả lời popup "Mockup M1 (Trang chủ) đã sẵn sàng. Bạn duyệt chưa?":

```text
Thêm Mockup khác hiện đại hơn, phù hợp với giới trẻ
Thêm Mockup khác phù hợp với trẻ em
```

### Câu hỏi làm rõ

| # | Câu hỏi | Trả lời của người dùng |
|---|---|---|
| 1 | Câu 1/1: Hai mockup mới dùng để làm gì? | nếu có mockup nào vượt trội thì dùng mockup đó. nếu không thì cho người xem tự chọn phong cách |
| — | Mình hiểu yêu cầu của bạn như trên, đúng chưa? | Đúng, hãy bắt đầu |
| 2 | Bạn chọn cách dùng 3 mockup trang chủ (M1 Chuẩn, M1b Giới trẻ, M1c Trẻ em) thế nào? | Chỉ dùng M1b |

### Đã sửa
- mockup: thêm M1b (Giới trẻ) và M1c (Trẻ em); M1b được chọn và duyệt; M1, M1c giữ làm phương án tham khảo
- spec: sửa AC-13 (theo M1b, cập nhật danh sách khối); sửa Giả định về phong cách; viết lại mục Mockup
- plan: sửa T4, T5 (vẽ theo M1b, bỏ phụ thuộc duyệt M1, trạng thái ⬜ Chưa làm); sửa T6, T9, T10 (theo M1b); T6, T7, T9, T10 → ⬜ Chưa làm
- test: sửa FE-6 → ⬜ Chưa test, "Cần test lại (CR-2)"

## CR-1 · 2026-12-12 12:12 · Model: Opus 5.5
- **Loại:** Tạo tính năng

### Prompt

```text
tham khảo:

* \Rubik\mockup\Rubik World Homepage Showcase.png
* \Rubik\mockup\Gemini_Generated_Image_jp9mp8jp9mp8jp9m.png


lên kế hoạch tạo trang web:

* hướng dẫn giải Rubik 2x2, 3x3 .v.v.
* chơi Rubik online (3D)
* giới thiệu về Rubik
* có các bài báo, ảnh, video, blog chủ đề về Rubik
* có 2 theme sáng tối
* hỗ trợ nhiều ngôn ngữ nhất có thể
* phải hỗ trợ ngôn ngữ của các quốc gia quan tâm nhiều đến Rubik:
   * Mỹ
   * Trung Quốc
   * Ba Lan
   * Úc
   * Vương quốc Anh
   * Canada
   * Nga
   * New Zealand
   * Hàn Quốc
   * Singapore
   * Ấn Độ
   * Nhật Bản
   * Brazil
   * Pháp
   * Đức
   * Việt Nam
* không có chức năng Login
* có chức năng đếm số người online nếu có thể (trang web dùng Github Pages)
* chức năng mua sắm (liệt kê sản phẩm và link đến bên thứ 3)
* thêm chức năng quan trọng khác nếu cần
* thêm các thông tin quan trọng khác nếu cần
* hãy hỏi thêm những vấn đề chưa dõ
```

### Câu hỏi làm rõ

| # | Câu hỏi | Trả lời của người dùng |
|---|---|---|
| 1 | Câu 1/8: Hai mockup khác nhau về tên và phong cách. Trang web nên theo mockup nào làm chính? | Kết hợp (Recommended) |
| 2 | Câu 2/9: Trang web sẽ lấy tên gì? | Rubik A4 |
| 3 | Câu 3/9: Dùng công nghệ nào để xây trang (phải chạy được trên GitHub Pages, chỉ file tĩnh)? | Astro + Three.js (Recommended) |
| 4 | Câu 4/9: Ngoài 12 ngôn ngữ bắt buộc, thêm ngôn ngữ nào? | "Hindi, Trung phồn thể", "Malay, Tamil", "Tây Ban Nha, Ý, Indonesia, Thái" |
| 5 | Câu 5/9: Với 20 ngôn ngữ, phần nào cần dịch và dịch bằng cách nào? | AI dịch toàn bộ (Recommended) |
| 6 | Câu 6/9: Đếm số người online bằng cách nào? | Liệt kê các cách làm, chốt và làm sau |
| 7 | Câu 7/9: Xử lý các tính năng cần máy chủ trong mockup (Login, Bảng xếp hạng, PVP, Giải đấu, Diễn đàn) thế nào? | Lưu cục bộ, bỏ phần còn lại (Recommended) |
| 8 | Câu 8/9: Trang mua sắm sẽ dẫn link tới đâu? (có thể chọn nhiều, link hiển theo ngôn ngữ/khu vực) | Amazon (Affiliate), AliExpress / Temu, Shopee / Lazada / Tiki, Shop chuyên Rubik |
| 9 | Câu 9/9: Nội dung bài báo, ảnh, video, blog lấy từ đâu? | AI viết + nhúng YouTube (Recommended) |
| — | Mình hiểu yêu cầu của bạn như trên, đúng chưa? | Đúng, hãy bắt đầu |

> Đính chính của AI: câu 4 và 5 ghi "12 ngôn ngữ bắt buộc" và "20 ngôn ngữ" là đếm sai. 16 quốc gia trong prompt dùng **10 ngôn ngữ** (Anh, Trung giản thể, Ba Lan, Nga, Hàn, Nhật, Bồ Đào Nha, Pháp, Đức, Việt); cộng 8 ngôn ngữ chọn thêm = **18 ngôn ngữ**. Lựa chọn của người dùng không đổi, xem `spec.md` mục Ngôn ngữ.

### Đã sửa
- spec: tạo AC-1 → AC-40
- plan: tạo T1 → T38
- test: tạo các mục test cho mọi AC
- mockup: tạo M1 Trang chủ (sáng / tối, desktop / mobile)

## Nhật ký triển khai
- 2026-12-12 12:12 — Lập Plan (Opus 5.5) · CR-1. Chưa triển khai việc nào.
- 2026-12-12 12:30 — Người dùng chưa duyệt M1, yêu cầu: "Thêm Mockup khác hiện đại hơn, phù hợp với giới trẻ / Thêm Mockup khác phù hợp với trẻ em"; trả lời làm rõ: "nếu có mockup nào vượt trội thì dùng mockup đó. nếu không thì cho người xem tự chọn phong cách". Đã vẽ M1b (Giới trẻ) và M1c (Trẻ em) (Opus 5.5). Người dùng chọn M1b → CR-2.
- 2026-12-12 13:10 — T1 hoàn thành (Opus 5.5) · CR-2. Kiến trúc chi tiết ghi vào plan.md.
- 2026-12-12 13:10 — T2 hoàn thành phần code (Opus 5.5) · CR-2. Việc có nhãn [SONNET], Opus làm theo yêu cầu trực tiếp của người dùng ("Bắt đầu triển khai T1, T2,T3 bằng Opus"). 2 file workflow (.github/workflows/ci.yml, deploy.yml) không ghi được vào repo bằng công cụ từ xa (thư mục được bảo vệ) → gửi file để người dùng tự chép. Còn chờ bật GitHub Pages + push để kiểm deploy.
- 2026-12-12 13:10 — T3 phần lớn xong (Opus 5.5) · CR-2. Người dùng chọn Claude API ("Claude API (Recommended)"). Chưa dịch thật vì cần API key của người dùng.
- 2026-12-12 14:00 — T3 hoàn thành (Opus 5.5) · CR-2. Người dùng dùng Claude Team, chưa có API key, yêu cầu: "hướng dẫn tôi tìm hoặc bạn hãy tự dịch mà không cần API key"; chọn phạm vi "notation.mdx + chuỗi giao diện (Recommended)". Opus dịch trực tiếp notation.mdx sang 17 ngôn ngữ và 20 chuỗi giao diện sang 16 ngôn ngữ, ghi bằng quy trình của script (model: claude-opus-5-5, machine: true, reviewed: false). Sửa test i18n.test.ts: kiểm tra đủ khóa cho cả 18 file chuỗi giao diện.
- 2026-12-12 14:20 — T6 hoàn thành (Opus 5.5) · CR-2. Đổi cách làm font (Loại: đổi cách làm, chỉ sửa plan): Inter tự host cho Latin / Việt / Cyrillic, font hệ điều hành cho Trung / Nhật / Hàn / Ấn / Tamil / Thái thay vì tự host Noto cho mọi chữ — lý do: dung lượng và Astro không tách CSS font theo ngôn ngữ. Người dùng đã đồng ý ở bước xác nhận.
- 2026-12-12 14:20 — T4 (nhãn [SONNET], Opus làm theo yêu cầu trực tiếp "tiếp tục triển khai T4, T5,T6 bằng Opus") và T5 hoàn thành (Opus 5.5): mockup M2–M12, 11 file HTML + 64 ảnh PNG. Chờ người dùng duyệt.
- 2026-12-12 14:25 — Người dùng duyệt mockup M2–M12 ("Duyệt, bắt đầu code FE/UI"). Mở khóa các việc code FE/UI (11 việc chuyển từ ⏸ Chờ duyệt mockup sang ⬜ Chưa làm).
- 2026-12-12 14:35 — T7, T8, T9 hoàn thành, T10 làm một phần (Sonnet 5.5, theo yêu cầu "tiếp tục"). 112 unit + 10 E2E đạt; lint, astro check, build đạt. Chuỗi UI mới (49 khóa) chỉ có en + vi; vi chưa duyệt. Test `i18n.test.ts` đổi từ "đủ khóa" sang "không thừa khóa" cho tới T34.
- 2026-12-12 14:45 — T11 (engine cube NxN) và T12 (điều khiển) hoàn thành (Opus 5.5). Thêm `three` 0.187. 52 unit test mới (tổng 164) + 7 E2E mới (tổng 17) đạt; Playwright chạy WebGL bằng SwiftShader. Trang thử `/dev/cube/`. fps ≥ 50 chưa kiểm trên máy thật (FE-9). T13 (trang Chơi, [SONNET]) giữ ⬜ cho Sonnet.
- 2026-12-12 15:08 — T15 (scramble WCA), T14 (Timer), T13 (trang Chơi) hoàn thành (Sonnet 5.5). Thêm `cubing`. 205 unit + 29 E2E đạt; lint, astro check, Prettier, build, i18n đạt. Chuỗi UI mới (78 khóa tổng) chỉ có en + vi; vi chưa duyệt. Timer dùng localStorage thay IndexedDB (ghi trong T14).
- 2026-12-12 17:05 — T16–T25 hoàn thành, T26 gần xong (Opus 5.5, theo yêu cầu "tiếp tục làm đến T26 bằng Opus" — làm cả việc [SONNET] T17, T18, T20, T24, T25). Thêm `@astrojs/rss`. Đổi schema: algorithms (mỗi file một bộ), records (`competition`, `year`, `date` tuỳ chọn), videos (`durationSec`, `channelUrl`, `publishedAt` tuỳ chọn, thêm `order`), guides (`courseTitle`, `courseSummary`, `minutes`). 798 unit + 39 E2E đạt. Nội dung vi do AI viết, chưa duyệt. Còn thiếu 1/20 video; quyền nhúng video và kỷ lục WCA cần kiểm trên máy thật.
