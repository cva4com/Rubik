# Rubik A4

Guide to Solving a Rubik's Cube — trang web học giải Rubik, chơi Rubik 3D, bấm giờ và khám phá speedcubing, 18 ngôn ngữ, không cần đăng nhập.

- Trang web: https://cva4com.github.io/Rubik/
- Kế hoạch: [`docs/specs/001-rubik-a4-website/`](docs/specs/001-rubik-a4-website/) (spec, plan, test, changelog)
- Mockup: [`docs/mockups/`](docs/mockups/)

## Cần có

- Node.js **22.23.4 trở lên** (khuyên dùng Node 24, xem `.nvmrc`)
- npm 10 trở lên

## Bắt đầu

```bash
npm install
npm run dev          # http://localhost:4321/Rubik/
```

## Lệnh thường dùng

| Lệnh                 | Việc                                             |
| -------------------- | ------------------------------------------------ |
| `npm run dev`        | Chạy thử khi đang phát triển                     |
| `npm run build`      | Build trang tĩnh vào `dist/`                     |
| `npm run lint`       | ESLint                                           |
| `npm run format`     | Prettier (tự sửa định dạng)                      |
| `npm run check`      | Kiểm tra kiểu TypeScript / Astro                 |
| `npm test`           | Unit test (Vitest)                               |
| `npm run test:e2e`   | Test E2E (Playwright, cần `npm run build` trước) |
| `npm run translate`  | Dịch nội dung bằng Claude API (xem bên dưới)     |
| `npm run i18n:check` | Báo cáo bản dịch thiếu / lỗi thời                |

Lần đầu chạy E2E: `npx playwright install chromium`.

## Dịch nội dung (18 ngôn ngữ)

Nội dung gốc viết bằng tiếng Anh trong `src/content/<collection>/en/`, chuỗi giao diện trong `src/i18n/ui/en.json`.
Bản dịch nằm ở thư mục cùng tên theo mã ngôn ngữ (`vi`, `ja`, `zh-cn`...).

1. Sao chép `.env.example` thành `.env` và điền `ANTHROPIC_API_KEY` (file `.env` không được commit).
2. Xem trước sẽ dịch những gì: `npm run translate -- --dry-run`
3. Dịch:

```bash
npm run translate -- --lang vi --file src/content/guides/en/notation.mdx   # 1 file, 1 ngôn ngữ
npm run translate -- --lang all                                            # mọi thứ còn thiếu / lỗi thời
npm run translate -- --lang ja,ko --ui                                     # chỉ chuỗi giao diện
npm run translate -- --lang vi --verify                                    # dịch xong nhờ AI rà lại
```

- Mặc định chỉ dịch phần **còn thiếu hoặc lỗi thời**; thêm `--force` để dịch lại tất cả.
- `--mock`: chạy thử bằng bộ dịch giả, không gọi API, không tốn phí.
- Sau khi người đọc duyệt / sửa tay bản dịch: `npm run translate -- --lang vi --mark-reviewed` để ghi nhận bản dịch đó là mới nhất và đã duyệt.
- Thuật ngữ thống nhất: `src/i18n/glossary.json`.

Mỗi bản dịch ghi mã băm của bản gốc (`i18n.sourceHash`). Khi bản gốc đổi, `npm run i18n:check` báo bản dịch **lỗi thời** và CI sẽ fail.

## Deploy

Push lên `main` → GitHub Actions chạy CI rồi deploy lên GitHub Pages (`.github/workflows/deploy.yml`).
Lần đầu cần bật: **Settings → Pages → Source: GitHub Actions**.

Dùng tên miền riêng: đặt biến môi trường `SITE_URL=https://ten-mien` và `BASE_PATH=/` khi build, thêm file `public/CNAME`.
