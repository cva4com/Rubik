# Plan: 001 — Trang web Rubik A4

- Model lập Plan: Opus 5.5 · Trạng thái: Đang triển khai
- Đồng bộ với spec: CR-2
- Ngày tạo: 2026-12-12

## Thiết kế

### Bối cảnh

- Repo `G:\GitHub\Rubik` mới có `README.md`, `.gitignore` và thư mục `mockup/` (2 ảnh mockup, 2 tài liệu tham khảo). Chưa có code → dự án **đang phát triển từ đầu**, không có convention cũ cần giữ.
- Hosting: GitHub Pages, chỉ phục vụ file tĩnh. Mọi thứ cần lưu trữ (thành tích Timer, tiến độ học, theme, ngôn ngữ) lưu trên trình duyệt người dùng.

### Công nghệ

| Hạng mục | Lựa chọn | Ghi chú |
|---|---|---|
| Khung trang | **Astro** (output tĩnh), TypeScript | Trang render sẵn HTML → SEO tốt; JS chỉ tải ở phần tương tác ("islands") |
| Nội dung | Astro Content Collections, Markdown / MDX | Mỗi bài một file cho mỗi ngôn ngữ |
| Đa ngôn ngữ | Route động `src/pages/[lang]/` + thư viện `src/i18n/` tự viết (không dùng i18n routing có sẵn của Astro), chuỗi UI dạng JSON | Fallback về `en` kèm thông báo — xem "Kiến trúc chi tiết" |
| 3D | **Three.js** — engine cube tự viết (NxN) | InstancedMesh để nhẹ máy |
| Scramble, puzzle khác NxN | **cubing.js** (scramble chuẩn WCA, hiển thị Pyraminx / Megaminx / Skewb / Square-1 trong hướng dẫn) | MPL-2.0 OR GPL-3.0: dùng theo MPL-2.0 (đã kiểm ở T1) |
| Solver 3x3 | Kociemba two-phase: `cubejs` (MIT) chạy trong Web Worker; dự phòng: bộ giải 3x3 của cubing.js | Đã kiểm ở T1; `cubejs` không cập nhật từ 2022 → đo thử ở T16 |
| Tìm kiếm | **Pagefind** (chỉ mục tĩnh, tách theo ngôn ngữ) | Cần thử với tiếng Thái (xem Rủi ro) |
| Font | **Inter** (biến thể variable, `@fontsource-variable/inter`, OFL-1.1) tự host cho Latin / tiếng Việt / Cyrillic, trình duyệt chỉ tải phần ký tự cần (unicode-range); Trung / Nhật / Hàn / Devanagari / Tamil / Thái dùng font hệ điều hành (PingFang, Microsoft YaHei, Hiragino, Yu Gothic, Malgun, Nirmala UI, Leelawadee… dự phòng Noto) | Đổi ở T6 (2026-12-12): tự host Noto CJK / Ấn / Thái nặng vài MB mỗi trang và Astro không tách CSS font theo ngôn ngữ được; font hệ điều hành trên Windows / macOS / Android / iOS đã đủ chữ (AC-11) |
| Ảnh | `astro:assets` + Sharp → AVIF / WebP | |
| Video | YouTube nhúng kiểu "lite" (youtube-nocookie, tải khi bấm) | |
| Bình luận | **giscus** (GitHub Discussions) | Đọc không cần đăng nhập; viết bình luận cần tài khoản GitHub (do GitHub quản lý, không phải Login của trang) |
| PWA | `@vite-pwa/astro` | |
| Test | Vitest (unit), Playwright (E2E, chụp ảnh 2 theme), Lighthouse CI | Node.js ≥ 22.23.4 (Astro 7), CI dùng Node 24 |
| Deploy | GitHub Actions → GitHub Pages | |

### Cấu trúc thư mục (đã tạo ở T2)

```text
Rubik/
├── .github/workflows/
│   ├── ci.yml                  ← lint, format, type check, unit test, bản dịch lỗi thời, build, E2E
│   └── deploy.yml              ← chạy ci.yml rồi deploy GitHub Pages (withastro/action)
├── astro.config.ts             ← site https://cva4com.github.io, base /Rubik (đổi bằng SITE_URL, BASE_PATH)
├── public/                     ← favicon (sau này: manifest, font)
├── scripts/
│   ├── translate.ts            ← dịch bằng Claude API (T3)
│   ├── check-translations.ts   ← báo bản dịch thiếu / lỗi thời
│   ├── serve-dist.ts           ← máy chủ tĩnh cho E2E (mô phỏng GitHub Pages)
│   └── i18n/                   ← core (hash, frontmatter, placeholder), ui, status, glossary, translator
├── src/
│   ├── content.config.ts       ← schema mọi collection
│   ├── i18n/
│   │   ├── locales.ts          ← 18 ngôn ngữ, mã URL ↔ mã BCP 47, khu vực mua sắm
│   │   ├── detect.ts           ← chọn ngôn ngữ từ trình duyệt
│   │   ├── fallback.ts         ← chọn bản dịch / fallback tiếng Anh
│   │   ├── index.ts            ← t(), localizePath(), alternates()
│   │   ├── translatable.ts     ← collection và trường frontmatter được dịch
│   │   ├── glossary.json       ← thuật ngữ Rubik × 17 ngôn ngữ (bản nháp, cần duyệt)
│   │   └── ui/{en,vi,...}.json + ui/meta/{lang}.json  ← chuỗi giao diện + mã băm lúc dịch
│   ├── content/<collection>/<lang>/...  ← guides, articles, blog, videos, gallery, products
│   ├── data/                   ← algorithms/*.json, products/*.json, records.json (không phụ thuộc ngôn ngữ)
│   ├── cube/                   ← (T11) engine 3D, ký hiệu, solver worker
│   ├── components/  layouts/  styles/
│   └── pages/index.astro (chuyển hướng ngôn ngữ), pages/[lang]/..., pages/404.astro
└── tests/{unit,e2e}/
```

### Kiến trúc chi tiết (T1 — chốt 2026-12-12, Opus 5.5)

**1. Định tuyến đa ngôn ngữ**
- Không dùng i18n routing có sẵn của Astro. Mọi trang nằm dưới `src/pages/[lang]/...` với `getStaticPaths()` sinh 18 bản. Lý do: cần hiện bản tiếng Anh **ngay tại URL của ngôn ngữ đang xem** kèm thông báo "chưa dịch" (AC-9); fallback có sẵn của Astro chỉ chuyển hướng hoặc rewrite, không có thông báo.
- URL: `{base}/{mã}/{đường-dẫn}/`, luôn có `/` cuối (`trailingSlash: 'always'`), slug tiếng Anh cho mọi ngôn ngữ. Mã URL viết thường (`zh-cn`, `pt-br`); thuộc tính `lang` / `hreflang` dùng mã BCP 47 (`zh-CN`, `pt-BR`).
- Trang gốc `{base}/`: script chọn theo thứ tự — ngôn ngữ đã lưu trong `localStorage` (`rubik-a4:locale`, chỉ ghi khi người xem bấm chọn) → `navigator.languages` (`matchBrowserLanguage`) → `en`. Không có JavaScript: `<noscript>` chuyển sang `/en/`. Trang gốc có `noindex` và không vào sitemap.
- Quy tắc khớp ngôn ngữ trình duyệt: `zh-Hant/TW/HK/MO` → `zh-tw`, các `zh` khác → `zh-cn`; mọi `pt-*` → `pt-br`; `in` → `id`; còn lại lấy phần ngôn ngữ chính.
- SEO: mỗi trang có `canonical`, 18 thẻ `hreflang` + `x-default` (trỏ về trang gốc); sitemap dùng `@astrojs/sitemap` với cấu hình i18n.

**2. Nội dung và fallback**
- Nội dung có chữ: `src/content/<collection>/<lang>/<slug>.md(x)` → id `<lang>/<slug>`. Bản gốc tiếng Anh là nguồn sự thật: trang chỉ tồn tại nếu có bản `en`.
- `resolveLocalized(entries, locale)`: có bản dịch → dùng bản dịch; không có → dùng bản `en`, `isFallback = true` (hiện thông báo `content.untranslated`). Bản dịch máy chưa duyệt → `isMachine = true` (hiện `content.machineTranslated`).
- Chuỗi giao diện: `t(locale, key)` lấy từ `ui/<lang>.json`, thiếu thì dùng `en`. Kiểu `UiKey` sinh từ `en.json` nên gõ sai khóa là lỗi TypeScript.
- Dữ liệu không phụ thuộc ngôn ngữ (thuật toán, dữ liệu sản phẩm, kỷ lục) nằm ở `src/data/`, không dịch; phần chữ của sản phẩm nằm ở collection `products` theo ngôn ngữ, slug trùng `id` dữ liệu.

**3. Schema collection** (`src/content.config.ts`)

| Collection | Nguồn | Trường chính |
|---|---|---|
| `guides` | `content/guides/<lang>/**/*.md(x)` | title, description, puzzle, method?, level, order, updatedDate, draft |
| `articles`, `blog` | `content/<c>/<lang>/**/*.md(x)` | title, description, pubDate, updatedDate?, tags, cover? (ảnh), coverAlt?, author, draft |
| `videos` | `content/videos/<lang>/*.md` | title, description, youtubeId, bilibiliId?, durationSec, topic, channel, channelUrl, publishedAt |
| `gallery` | `content/gallery/<lang>/*.md` | title, alt, image, credit, license, sourceUrl? |
| `products` | `content/products/<lang>/*.md` | name, blurb |
| `productData` | `data/products/*.json` | brand, type, magnetic, image, links[{store, region, url, affiliate}] |
| `algorithms` | `data/algorithms/*.json` | puzzle, set, group?, caseName, algs[{alg, note?}], verify |
| `records` | `data/records.json` | event, type, result, holder, country, date, source, checkedAt |

Mọi collection có chữ đều có trường tùy chọn `i18n` {source, sourceHash, machine, reviewed, translatedAt?, model?} do script dịch ghi. Collection rỗng chỉ báo cảnh báo khi build, không lỗi.

**4. Thư viện và giấy phép (đã kiểm 2026-12-12)**

| Thư viện | Phiên bản | Giấy phép | Ghi chú |
|---|---|---|---|
| astro, @astrojs/mdx, @astrojs/sitemap | 7.5 / 8.2 / 3.7 | MIT | |
| three | 0.187 | MIT | T11 |
| cubing | 0.66 | MPL-2.0 OR GPL-3.0 | Dùng theo MPL-2.0, không sửa mã của thư viện |
| cubejs | 1.3.2 | MIT | Không cập nhật từ 06/2022; đo tốc độ, độ đúng ở T16, kém thì dùng cubing.js |
| pagefind | 1.6 | MIT | T29 |
| @vite-pwa/astro | 2.0 | MIT | T31 |
| @fontsource/noto-sans* | — | OFL-1.1 | T6 |
| @anthropic-ai/sdk | 1.20 | Apache-2.0 | Chỉ dùng trong script dịch (devDependency) |

**5. Kiểm thử**
- Unit: Vitest dùng cấu hình Vite của Astro (`getViteConfig`).
- E2E: Playwright chạy trên bản build qua `scripts/serve-dist.ts` (phục vụ `dist/` dưới `/Rubik/` như GitHub Pages; không dùng `astro preview` vì lệnh này có thể tự chạy nền). Có thể chỉ định Chromium có sẵn bằng biến `CHROMIUM_PATH`.

### Sơ đồ trang và URL

| Trang | URL (ví dụ tiếng Việt) |
|---|---|
| Trang chủ | `/vi/` |
| Hướng dẫn | `/vi/guides/`, `/vi/guides/3x3/beginner/`, `/vi/guides/notation/` |
| Chơi online | `/vi/play/?size=3&state=...` |
| Công cụ | `/vi/tools/timer/`, `/vi/tools/solver/`, `/vi/tools/scramble/`, `/vi/tools/algorithms/` |
| Giới thiệu | `/vi/about-rubik/` (lịch sử, loại cube, kỷ lục, speedcubing) |
| Bài báo / Blog | `/vi/articles/`, `/vi/blog/`, `/vi/tags/{tag}/`, `/vi/rss.xml` |
| Video / Ảnh | `/vi/videos/`, `/vi/gallery/` |
| Mua sắm | `/vi/shop/` |
| Cộng đồng | `/vi/community/` |
| Pháp lý | `/vi/privacy/`, `/vi/terms/`, `/vi/affiliate-disclosure/`, `/vi/contact/` |

### Quy trình dịch AI (đã làm ở T3)

1. Nội dung gốc tiếng Anh: `src/content/*/en/`; chuỗi giao diện gốc: `src/i18n/ui/en.json`.
2. `npm run translate` gửi từng file sang **Claude API** (model mặc định `claude-sonnet-5-5`, đổi bằng `ANTHROPIC_MODEL`), kèm thuật ngữ từ `glossary.json`. Frontmatter: chỉ dịch các trường trong `TRANSLATABLE_FIELDS`; thân bài: code, ký hiệu thuật toán (code trong dòng), component MDX, `{...}`, URL, chú thích HTML được thay bằng `⟦n⟧` trước khi gửi và khôi phục sau; thiếu hoặc thừa `⟦n⟧` → báo lỗi, không ghi file.
3. Bản dịch ghi frontmatter `i18n: {source, sourceHash, machine: true, reviewed: false, translatedAt, model}`. Chuỗi giao diện ghi mã băm từng khóa vào `ui/meta/<lang>.json`; biến `{name}` phải giữ nguyên.
4. `npm run i18n:check` so mã băm: thiếu / lỗi thời / chưa theo dõi. CI chạy `--fail-on=stale`: bản gốc đổi mà chưa dịch lại thì CI fail (AC-12). Thiếu bản dịch không làm CI fail (trang hiện bản tiếng Anh).
5. Mặc định chỉ dịch phần thiếu hoặc lỗi thời (`--force` để dịch lại hết); `--dry-run` xem trước; `--mock` chạy thử không gọi API; `--verify` nhờ AI rà lại bản dịch và in danh sách vấn đề.
6. Bản tiếng Việt: bạn duyệt rồi chạy `--mark-reviewed` để đánh dấu đã duyệt. Các ngôn ngữ khác giữ nhãn "Bản dịch máy" cho tới khi có người duyệt.
7. API key đặt trong `.env` (không commit). Script chạy tay, không chạy tự động trong CI, để kiểm soát chi phí.

### Mua sắm — quy tắc chọn link theo khu vực (thiết kế cho T27)

| Ngôn ngữ đang xem | Link hiện trước |
|---|---|
| `en`, `de`, `fr`, `it`, `es`, `ja`, `pt-br`, `hi`, `pl` | Amazon của thị trường tương ứng (.com, .de, .fr, .it, .es, .co.jp, .com.br, .in, .pl), rồi shop chuyên Rubik, AliExpress |
| `vi` | Shopee / Lazada / Tiki Việt Nam, rồi AliExpress |
| `id`, `ms`, `th` | Shopee / Lazada của nước tương ứng, rồi AliExpress |
| `zh-cn` | Shop chuyên Rubik / sàn Trung Quốc (Taobao, JD), rồi AliExpress |
| `zh-tw`, `ko`, `ru`, `ta` | Shop chuyên Rubik, AliExpress / Temu |

- Người xem luôn mở được danh sách tất cả link của sản phẩm.
- Không lưu giá cố định (giá thay đổi liên tục); chỉ ghi "khoảng giá tham khảo" kèm ngày cập nhật, hoặc không ghi giá.
- Mỗi chương trình affiliate (Amazon Associates từng thị trường, AliExpress Portals, Shopee / Lazada Affiliate, shop chuyên Rubik) phải được **bạn tự đăng ký**; khi chưa có mã affiliate thì dùng link thường.

### Đếm số người online — các phương án (chưa chốt)

GitHub Pages không chạy code máy chủ, nên mọi phương án đều cần một dịch vụ ngoài.

| # | Phương án | Gói miễn phí | Ưu điểm | Nhược điểm |
|---|---|---|---|---|
| A | **Firebase Realtime Database** (presence) | Tối đa 100 kết nối đồng thời, không nâng được ở gói Spark; vượt thì kết nối mới bị từ chối | Dễ làm, có sẵn cơ chế presence, ~50 dòng code | 100 người là trần cứng; người thứ 101 không được đếm (hiện "100+") |
| B | **Supabase Realtime** (Presence) | 200 kết nối đồng thời, 100 tin nhắn/giây | Trần cao gấp đôi Firebase | Dự án miễn phí bị tạm dừng nếu ít hoạt động database trong 7 ngày; Presence có thể không được tính là hoạt động database → phải có việc "giữ sống" |
| C | **Cloudflare Worker + Durable Object** (WebSocket Hibernation) | Durable Objects dùng được ở gói Workers Free từ 04/2025; giới hạn 100.000 request/ngày, vượt thì lỗi đến 00:00 UTC | Không có trần kết nối cố định; đếm chính xác; có thể gắn tên miền riêng | Phải tự viết và deploy Worker (~100 dòng), cần tài khoản Cloudflare |
| D | **Heartbeat ước lượng** (Cloudflare Worker + KV / D1, trình duyệt gửi tín hiệu mỗi 60 giây, đếm "hoạt động trong 5 phút qua") | Như C | Rẻ request hơn C, đơn giản | Không theo thời gian thực, sai số vài phút |
| E | **Không đếm online**, chỉ hiện tổng lượt xem (GoatCounter / Cloudflare Web Analytics) | Miễn phí | Không phải bảo trì | Không đáp ứng "số người online" |

**Đề xuất của AI:** C (hoặc D nếu muốn đơn giản), vì không có trần 100 / 200 người và không bị tạm dừng. Bạn chốt ở việc T36.

### Nguyên tắc áp dụng

- Không có Login. Mọi dữ liệu người dùng (theme, ngôn ngữ, thành tích, tiến độ) lưu `localStorage` / IndexedDB, có nút xóa dữ liệu.
- Không hard-code chuỗi giao diện: mọi chữ hiển thị lấy từ `src/i18n/ui/*.json`.
- Không hard-code link mua sắm trong component: lấy từ `content/products/*.json`.
- Code FE/UI chỉ bắt đầu khi mockup tương ứng đã được duyệt; code phải khớp mockup.
- Mỗi giai đoạn deploy được và dùng được ngay.

### Lộ trình giai đoạn

| Giai đoạn | Mục tiêu | Việc |
|---|---|---|
| GĐ1 — MVP | Trang chạy được bằng `en` + `vi`: trang chủ, theme, chơi 3D, Timer, hướng dẫn 2x2 / 3x3 | T1–T15, T18–T21 |
| GĐ2 — Nội dung đầy đủ | Mọi hướng dẫn, Solver, thư viện thuật toán, Giới thiệu, Bài báo / Blog / Video / Ảnh, Mua sắm | T16, T17, T22–T28, T32 |
| GĐ3 — Toàn cầu | Đủ 18 ngôn ngữ, tìm kiếm, SEO, PWA, pháp lý, kiểm tra chất lượng | T29–T31, T33–T35 |
| GĐ4 — Đếm online | Chốt và làm bộ đếm online, đối chiếu toàn bộ spec | T36–T38 |

### Việc bạn cần tự làm (không phải code)

- Duyệt `spec.md` (đặc biệt mục **Giả định**). Mockup trang chủ M1b đã được chọn.
- Bật GitHub Pages (Source: GitHub Actions) và GitHub Discussions cho repo.
- Đăng ký các chương trình affiliate muốn dùng, gửi mã affiliate.
- Chuẩn bị API key cho quy trình AI dịch (T3, T34).
- Chọn phương án đếm online (T36) và tạo tài khoản dịch vụ tương ứng.
- Duyệt bản tiếng Việt của nội dung.
- Tự chạy git commit / push (AI không tự commit).

## Tổng quan phân công Model

| Model  | Số việc | Công sức (điểm) | Tỷ lệ công sức |
|--------|---------|-----------------|----------------|
| SONNET | 21      | 76              | 49%            |
| OPUS   | 17      | 79              | 51%            |
| **Tổng** | **38** | **155**        | 100%           |

## Danh sách công việc

> Sonnet KHÔNG được triển khai các việc gắn nhãn [OPUS].

### Phần nền tảng

#### T1. Thiết kế kiến trúc chi tiết `[OPUS]`
- **AC:** AC-1, AC-6, AC-8, AC-9, AC-10 · **Công sức:** 5 · **Phụ thuộc:** —
- **Lý do cần Opus:** thiết kế kiến trúc, chọn công nghệ và thư viện có đánh đổi lâu dài, kiểm tra giấy phép.
- **Mô tả:** chốt cấu trúc thư mục, schema Content Collections (guides, articles, blog, videos, gallery, algorithms, products), cách đặt URL, cách fallback ngôn ngữ, chọn thư viện solver và kiểm tra giấy phép (cubing.js, solver), cấu hình `base` cho GitHub Pages và tên miền riêng sau này. Viết kết quả vào mục "Thiết kế" của file này, đủ chi tiết để Sonnet làm tiếp.
- **Tiêu chí hoàn thành:** mục Thiết kế có schema từng collection, bảng thư viện + giấy phép, quy tắc fallback.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12) — xem "Kiến trúc chi tiết" ở mục Thiết kế

#### T2. Khởi tạo dự án và CI deploy `[SONNET]`
- **AC:** AC-1 · **Công sức:** 3 · **Phụ thuộc:** T1
- **Mô tả:** tạo dự án Astro + TypeScript, ESLint, Prettier, Vitest, Playwright; workflow `deploy.yml` build và deploy GitHub Pages; workflow `ci.yml` chạy lint + test cho pull request.
- **Tiêu chí hoàn thành:** push lên `main` → trang "Hello Rubik A4" xuất hiện ở `https://<tài-khoản>.github.io/Rubik/`.
- **Trạng thái:** ✅ Hoàn thành phần code (2026-12-12, Opus 5.5 theo yêu cầu trực tiếp của bạn). Build, lint, type check, 59 unit test, 5 E2E đều qua. Còn chờ bạn bật GitHub Pages và push để xác nhận deploy (HT-1).

#### T3. Quy trình AI dịch và bảng thuật ngữ `[OPUS]`
- **AC:** AC-12 · **Công sức:** 5 · **Phụ thuộc:** T1
- **Lý do cần Opus:** thiết kế quy trình nhiều bước, chất lượng dịch 18 ngôn ngữ, xử lý MDX không làm hỏng cú pháp.
- **Mô tả:** viết `scripts/translate.ts`, `scripts/check-translations.ts`, `glossary.json` (thuật ngữ Rubik × 18 ngôn ngữ), lệnh `npm run translate -- --lang vi --file ...`. Bảo vệ code, ký hiệu thuật toán (R U R' U') không bị dịch.
- **Tiêu chí hoàn thành:** dịch thử 1 bài sang 17 ngôn ngữ, ký hiệu thuật toán giữ nguyên; sửa file gốc → CI báo bản dịch lỗi thời.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12). Script, glossary, test xong. Vì chưa có API key, Claude Opus 5.5 dịch trực tiếp trong cuộc trò chuyện rồi đưa bản dịch qua đúng quy trình của script (kiểm tra placeholder, ghi `sourceHash`): `notation.mdx` × 17 ngôn ngữ và chuỗi giao diện × 16 ngôn ngữ; `i18n:check` báo 0 thiếu / 0 lỗi thời. Bảng thuật ngữ vẫn là bản nháp, cần người bản ngữ duyệt trước T34.

### Phần FE / UI — Mockup

#### T4. Mockup các trang nội dung (M2, M3, M8–M12) `[SONNET]`
- **AC:** AC-14, AC-18, AC-28, AC-29, AC-30, AC-31, AC-33, AC-38 · **Công sức:** 3 · **Phụ thuộc:** —
- **Mô tả:** vẽ mockup HTML + PNG (2 theme, desktop + mobile) theo phong cách M1b (Giới trẻ), lưu `docs/mockups/`.
- **Tiêu chí hoàn thành:** đủ file, được bạn duyệt.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5 theo yêu cầu trực tiếp của bạn) — M2, M3, M8–M12 ✅ đã duyệt 2026-12-12 14:25

#### T5. Mockup chơi 3D và công cụ (M4–M7) `[OPUS]`
- **AC:** AC-19 → AC-27 · **Công sức:** 5 · **Phụ thuộc:** —
- **Lý do cần Opus:** luồng UX mới, nhiều trạng thái (đang chơi, giải xong, lỗi WebGL, inspection, solver lỗi / đang tìm / phát lời giải).
- **Mô tả:** vẽ mockup HTML + PNG mọi trạng thái, 2 theme, desktop + mobile, theo phong cách M1b.
- **Tiêu chí hoàn thành:** đủ file, được bạn duyệt.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5) — M4–M7 kèm mọi trạng thái ✅ đã duyệt 2026-12-12 14:25

### Phần FE / UI — Khung trang

#### T6. Design system 2 theme, font đa ngôn ngữ `[OPUS]`
- **AC:** AC-4, AC-11 · **Công sức:** 3 · **Phụ thuộc:** T2
- **Lý do cần Opus:** quyết định thiết kế dùng lâu dài; tương phản AA cho cả 2 theme; chiến lược tải font CJK / Ấn / Thái không làm chậm trang.
- **Mô tả:** `tokens.css` theo M1b (theme tối: nền gần đen + neon; theme sáng: nền kem, viền đen 2px, bóng đổ cứng), component Button, Tile (bento), Chip, Tag, Badge, SectionHeader; lưới bento; font Inter tự host cho Latin / Việt / Cyrillic, font hệ điều hành cho chữ khác. Màu hồng và gradient neon đã được làm đậm hơn mockup M1b một chút để chữ trắng đạt AA.
- **Tiêu chí hoàn thành:** trang `/dev/ui` hiển thị đủ component ở 2 theme, kiểm tương phản đạt AA.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/styles/{tokens,base,global}.css`, `src/components/ui/{Button,Tile,BentoGrid,Chip,Tag,Badge,SectionHeader}.astro`, trang `/dev/ui/` (noindex, không vào sitemap); `tests/unit/contrast.test.ts` kiểm 17 cặp màu × 2 theme đạt ≥ 4.5:1. Màu viết một lần bằng `light-dark()`; theme chọn qua `color-scheme` / `data-theme` (T7 chỉ cần thêm nút và script).

#### T7. Chuyển theme sáng / tối `[SONNET]`
- **AC:** AC-3 · **Công sức:** 2 · **Phụ thuộc:** T6
- **Mô tả:** script inline trong `<head>` đặt theme trước khi vẽ trang; nút chuyển ở header; lưu `localStorage`; mặc định theo `prefers-color-scheme`.
- **Tiêu chí hoàn thành:** tải lại trang không nháy; đổi theme hệ điều hành khi chưa chọn → trang đổi theo.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). Script theme inline trong `BaseLayout`, `ThemeToggle.astro`; E2E kiểm nhớ lựa chọn và theo hệ điều hành.

#### T8. Hạ tầng 18 ngôn ngữ `[SONNET]`
- **AC:** AC-6, AC-7, AC-8, AC-9, AC-10 · **Công sức:** 5 · **Phụ thuộc:** T1, T2
- **Mô tả:** cấu hình Astro i18n 18 locale; file `ui/*.json` (bản `en`, `vi` đầy đủ, các bản khác sinh ở T34); bộ chọn ngôn ngữ; trang gốc `/` chuyển hướng theo `navigator.languages`; fallback `en` + thông báo; `hreflang`; sitemap.
- **Tiêu chí hoàn thành:** test E2E: vào `/` với trình duyệt `ja` → `/ja/`; với `sv` → `/en/`; đổi ngôn ngữ ở `/vi/guides/3x3/` → `/de/guides/3x3/`.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). Bộ chọn ngôn ngữ trong Header (giữ đúng trang, nhớ lựa chọn); chuỗi giao diện mới mới có `en` + `vi`, 16 ngôn ngữ còn lại dùng bản `en` tới T34.

#### T9. Header, menu, footer `[SONNET]`
- **AC:** AC-2, AC-5 · **Công sức:** 3 · **Phụ thuộc:** T6, T8
- **Mô tả:** header theo M1b (logo Rubik A4, menu dạng pill, ô tìm kiếm, ngôn ngữ, theme, chỗ cho bộ đếm online), menu thả xuống, menu mobile, footer (liên kết, affiliate disclosure, mạng xã hội). Không có Login.
- **Tiêu chí hoàn thành:** khớp mockup M1b ở 1280px và 390px.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). `components/layout/{Header,Footer,ThemeToggle}.astro`; chưa có ô tìm kiếm (T29) và bộ đếm online (T36).

#### T10. Trang chủ `[SONNET]`
- **AC:** AC-13 · **Công sức:** 3 · **Phụ thuộc:** T9, T13 (hero 3D), T24, T28
- **Mô tả:** dựng trang chủ theo M1b (hero + lưới bento + dải chữ chạy); các khối lấy dữ liệu từ collection (bài mới nhất, video, sản phẩm nổi bật). Hero dùng cube 3D nhẹ (tự xoay), có ảnh tĩnh thay thế khi chưa tải xong.
- **Tiêu chí hoàn thành:** khớp M1b ở 2 theme, desktop + mobile.
- **Trạng thái:** 🔄 Gần xong (2026-12-12, Opus 5.5). Đã thêm ô Video (3 video đầu) và Đọc gì hôm nay (3 bài mới nhất), ô Kỷ lục đọc từ `records.json`. Còn ô Mua sắm (chờ T28) và cube 3D thật ở hero (hiện SVG tĩnh).

### Phần FE / UI — Chơi online 3D

#### T11. Engine Rubik 3D NxN `[OPUS]`
- **AC:** AC-19, AC-21, AC-23 · **Công sức:** 8 · **Phụ thuộc:** T2
- **Lý do cần Opus:** thuật toán phức tạp (mô hình trạng thái NxN, xoay lớp, phát hiện đã giải), tối ưu hiệu năng cần đo đạc.
- **Mô tả:** module `src/cube/` không phụ thuộc UI: trạng thái cube 2x2–7x7, parser ký hiệu WCA (R, U', 2R, Rw, x, y, z, M, E, S…), hàng đợi animation, phát hiện giải xong (mọi hướng), xuất / nhập trạng thái dạng chuỗi ngắn (dùng cho URL). Vẽ bằng Three.js InstancedMesh.
- **Tiêu chí hoàn thành:** unit test: áp dụng chuỗi rồi chuỗi đảo → về trạng thái giải; 3x3 đạt từ 50 fps trên máy tầm trung.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/cube/{model,notation,state-string,view}.ts`: sticker lưu toạ độ nguyên "nhân đôi"; ký hiệu R U F L D B, ', 2, Rw / r / 3Rw, 2R, M E S, x y z, nhóm ngoặc lặp `(…)2`; chuỗi trạng thái `n-<base36>` (3x3: 29 ký tự); hàng đợi animation tự tăng tốc khi dài; Three.js 2 InstancedMesh, chỉ vẽ khi có thay đổi. Trang thử `/dev/cube/`. Đo trên máy không GPU (SwiftShader): ~37 fps; **cần đo lại trên máy thật** (tiêu chí ≥ 50 fps). Bundle trang có cube ~145 KB gzip (Three.js) — xem lại ở T35.

#### T12. Điều khiển chuột, cảm ứng, bàn phím `[OPUS]`
- **AC:** AC-19 · **Công sức:** 5 · **Phụ thuộc:** T11
- **Lý do cần Opus:** suy ra lớp và chiều xoay từ hướng kéo trên mặt 3D ở mọi góc nhìn — logic nhiều điều kiện, dễ sai.
- **Mô tả:** kéo trên một ô → xoay lớp tương ứng; kéo ngoài cube → xoay góc nhìn; vuốt trên mobile; bảng phím tắt kiểu cstimer (J/F = U/U', I/K = R/R'…) có thể bật / tắt.
- **Tiêu chí hoàn thành:** test E2E kéo trên 6 mặt ở 3 góc nhìn cho đúng nước đi kỳ vọng.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/cube/drag.ts` (hàm thuần `pickTurn`) + xử lý pointer trong `view.ts`: kéo trên sticker quá 10px → xoay lớp theo hướng kéo; kéo ngoài cube → xoay góc nhìn; cảm ứng dùng cùng pointer event (`touch-action: none`); phím tắt cstimer `src/cube/keyboard.ts`, bật / tắt bằng `view.keyboard`. Kiểm bằng unit test 6 mặt × 3 góc nhìn × 4 hướng kéo + E2E kéo chuột thật trên WebGL.

#### T13. Trang Chơi online `[SONNET]`
- **AC:** AC-20, AC-22, AC-23 · **Công sức:** 5 · **Phụ thuộc:** T5, T11, T12, T15
- **Mô tả:** UI theo M4: chọn kích thước, Scramble, Reset, Undo / Redo, góc nhìn, toàn màn hình, tốc độ xoay, timer tích hợp, nút Chia sẻ (URL `?size=&state=`), thông báo khi không có WebGL.
- **Tiêu chí hoàn thành:** khớp M4; mở link chia sẻ → đúng trạng thái.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). `/{lang}/play/` theo M4: chọn kích thước, tốc độ xoay, Scramble WCA (dự phòng chuỗi ngẫu nhiên nếu không tải được cubing.js), Reset, Undo / Redo, góc nhìn, toàn màn hình, Chia sẻ (`?state=`), hộp "Đã giải!" (thời gian, số bước, TPS), thông báo khi không có WebGL. Chưa đối chiếu từng chi tiết với M4 bằng mắt ở trạng thái "đã giải" và "không WebGL" (xem FE-10, FE-11).

### Phần FE / UI — Công cụ

#### T14. Speed Timer `[SONNET]`
- **AC:** AC-24 · **Công sức:** 5 · **Phụ thuộc:** T5, T9, T15
- **Mô tả:** giữ Space / chạm để bắt đầu; inspection 15 giây (8 giây, 12 giây báo; quá 15 giây +2, quá 17 giây DNF theo luật WCA); ao5 / ao12 / ao100 (bỏ tốt nhất và tệ nhất, 2 DNF trong ao5 → DNF); nhiều phiên; lưu IndexedDB; xuất / nhập JSON, CSV; nút xóa dữ liệu.
- **Tiêu chí hoàn thành:** unit test cách tính ao5 / ao12 với các ca +2, DNF; khớp M5.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). `src/timer/{stats,controller,store}.ts` + trang `/{lang}/timer/`. **Khác plan:** lưu bằng `localStorage` (không dùng IndexedDB) vì dữ liệu nhỏ, đọc ghi đồng bộ, đơn giản hơn; xuất / nhập JSON và CSV; nhiều phiên cho mỗi loại puzzle; 2 lần bấm để xoá dữ liệu (không dùng hộp thoại). ao5 / ao12 / ao100 theo WCA (bỏ 5% mỗi đầu, DNF tính là tệ nhất).

#### T15. Scramble chuẩn WCA `[SONNET]`
- **AC:** AC-25 · **Công sức:** 2 · **Phụ thuộc:** T2
- **Mô tả:** bọc cubing.js để sinh scramble cho 2x2–7x7, Pyraminx, Megaminx, Skewb, Square-1; trang `/tools/scramble/` hiển thị scramble + hình trạng thái.
- **Tiêu chí hoàn thành:** sinh được scramble cho mọi loại, hiển thị đúng hình.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Sonnet 5.5). `src/lib/scramble.ts` (cubing.js, nạp lười), trang `/{lang}/tools/scramble/`; hình trải phẳng SVG cho 2×2–7×7, `twisty-player` 2D cho Pyraminx / Megaminx / Skewb / Square-1. `astro.config.ts` gom cubing vào chunk riêng và `setSearchDebug` chọn cách nạp worker tương thích Vite. Cần kiểm hình 4 loại puzzle không phải cube trên trình duyệt thật (FE-12).

#### T16. Solver 3x3 `[OPUS]`
- **AC:** AC-26 · **Công sức:** 8 · **Phụ thuộc:** T5, T11
- **Lý do cần Opus:** thuật toán phức tạp (Kociemba), kiểm tra trạng thái hợp lệ (số màu, hướng góc / cạnh, parity), hiệu năng trong Web Worker.
- **Mô tả:** nhập màu bằng lưới 2D (và tô trực tiếp trên 3D); kiểm tra hợp lệ với thông báo lỗi cụ thể; giải trong Web Worker; phát lời giải từng bước trên engine T11.
- **Tiêu chí hoàn thành:** 100 trạng thái ngẫu nhiên → đều có lời giải đúng; trạng thái lật 1 cạnh → báo lỗi đúng.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/solver/pieces.ts`: kiểm tra hợp lệ (thiếu ô, số màu, tâm, mảnh không tồn tại / lặp, lật cạnh, xoay góc, parity) với thông báo cụ thể; chuyển sang dạng mảnh thứ tự Reid (khớp cubing.js trên 200 trạng thái); giải bằng two-phase của cubing.js trong Web Worker của thư viện. Trang `/{lang}/tools/solver/` theo M6. 100 trạng thái ngẫu nhiên đều giải đúng, ≤ 26 bước.

#### T17. Thư viện thuật toán và trainer `[SONNET]`
- **AC:** AC-27 · **Công sức:** 5 · **Phụ thuộc:** T5, T18, T19
- **Mô tả:** dữ liệu JSON (OLL 57, PLL 21, F2L 41, 2x2 CLL 42, …), hình minh họa sinh tự động; lọc theo nhóm; trainer: hiện trường hợp ngẫu nhiên, bấm giờ, đánh dấu "đã thuộc" (lưu máy).
- **Tiêu chí hoàn thành:** mọi thuật toán qua bộ kiểm chứng T19; khớp M7.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). **Đổi cấu trúc dữ liệu:** mỗi file `src/data/algorithms/*.json` là một bộ (OLL 57, PLL 21 viết tay; F2L 41 và CLL 42 sinh bằng `scripts/gen-algs.ts` — tìm kiếm tối ưu trong <R,U,F>, đặt tên / nhóm tự động). Trang `/{lang}/algorithms/` và `/{lang}/algorithms/{oll|pll|f2l|cll}/` theo M7: hình case tự sinh (`src/lib/cube-diagram.ts`), lọc nhóm, "chỉ hiện chưa thuộc", đánh dấu đã thuộc (localStorage), Trainer (dialog, Space bấm giờ, xem công thức). Chưa có bộ "4×4 parity" như mockup (công thức parity nằm trong hướng dẫn 4×4).

### Phần FE / UI + Nội dung — Hướng dẫn

#### T18. Component minh họa thuật toán `[SONNET]`
- **AC:** AC-16 · **Công sức:** 3 · **Phụ thuộc:** T11
- **Mô tả:** `<AlgPlayer alg="R U R' U'" size="3" setup="..."/>` dùng lại engine T11, chỉ tải khi cuộn tới; phát, dừng, tua từng bước; với puzzle khác NxN dùng cubing.js.
- **Tiêu chí hoàn thành:** một trang có 30 AlgPlayer vẫn mượt (chỉ player đang hiện trên màn hình chạy).
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/components/AlgPlayer.astro` + `src/lib/alg-player.ts`: hình tĩnh trước, chỉ tạo WebGL khi cuộn tới, giải phóng khi rời màn hình (`forceContextLoss`); về đầu / lùi / phát–dừng / tới / về cuối / tốc độ 1×–2×–0.5×; Pyraminx / Megaminx / Skewb / Square-1 dùng `twisty-player`. Màu "vàng trên" (`YELLOW_TOP`).

#### T19. Bộ kiểm chứng thuật toán tự động `[OPUS]`
- **AC:** AC-17 · **Công sức:** 3 · **Phụ thuộc:** T11
- **Lý do cần Opus:** cần định nghĩa "trạng thái kỳ vọng" cho từng nhóm (OLL chỉ xét mặt trên, PLL xét hoán vị…) — logic nhiều điều kiện.
- **Mô tả:** test Vitest đọc mọi thuật toán trong `content/` (MDX + JSON), áp lên trạng thái đầu, so trạng thái kỳ vọng; chạy trong CI.
- **Tiêu chí hoàn thành:** thuật toán sai 1 ký tự → CI fail và chỉ ra file.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `src/cube/verify.ts` + `tests/unit/algorithms.test.ts`: OLL (giữ F2L, số cạnh lật theo nhóm), PLL (giữ F2L, mặt U một màu, kiểu chu trình góc / cạnh), F2L (chỉ đụng khe FR, giải xong F2L), CLL (giữ tầng dưới); mọi bộ: đủ số case, các case khác nhau đôi một, các công thức cùng case cho cùng case. MDX: mọi `<AlgPlayer expect=…>` được kiểm (solved / cross / first-layer / f2l / top-oriented). Đã thử sửa sai 1 ký tự → test fail, chỉ ra file và case.

#### T20. Khung trang hướng dẫn `[SONNET]`
- **AC:** AC-14, AC-18 · **Công sức:** 3 · **Phụ thuộc:** T4, T18
- **Mô tả:** layout hướng dẫn theo M3: mục lục, các bước, AlgPlayer, nút "đã học" từng bước, thanh tiến độ (lưu máy), bài trước / sau; trang danh sách hướng dẫn theo M2.
- **Tiêu chí hoàn thành:** khớp M2, M3; tiến độ còn sau khi tải lại.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). Khoá học = thư mục `src/content/guides/<lang>/<khoá>/<bước>.mdx` (thêm frontmatter `courseTitle`, `courseSummary`, `minutes`). `/{lang}/guides/` theo M2 (lộ trình, lọc puzzle / level, tiến độ), `/{lang}/guides/<khoá>/` (tổng quan), `/{lang}/guides/<khoá>/<bước>/` theo M3 (mục lục, đánh dấu đã học, bài trước / sau, thông báo bản dịch). Chưa có bình luận giscus (T32).

#### T21. Nội dung: ký hiệu, 2x2, 3x3 `[OPUS]`
- **AC:** AC-14, AC-15 · **Công sức:** 8 · **Phụ thuộc:** T19, T20
- **Lý do cần Opus:** nội dung chuyên môn cần chính xác, sai sót khiến người học không giải được.
- **Mô tả:** viết (tiếng Anh, rồi bản tiếng Việt) trang ký hiệu; 2x2 cơ bản + Ortega; 3x3 LBL (7 bước) + CFOP (Cross, F2L, OLL 2 look / full, PLL 2 look / full).
- **Tiêu chí hoàn thành:** mọi thuật toán qua T19; bạn đọc thử bản tiếng Việt.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). Tiếng Anh + tiếng Việt: ký hiệu (có sẵn), 2×2 cơ bản (3 bước), 2×2 Ortega (3 bước), 3×3 LBL (7 bước), CFOP (4 bước). Mọi thuật toán qua T19. **Bản tiếng Việt cần bạn đọc thử** (đang đánh dấu AI dịch, chưa duyệt).

#### T22. Nội dung: 4x4, 5x5, Pyraminx, Megaminx, Skewb, Square-1 `[OPUS]`
- **AC:** AC-14, AC-15 · **Công sức:** 8 · **Phụ thuộc:** T19, T20
- **Lý do cần Opus:** như T21; thêm xử lý parity 4x4 / 5x5.
- **Mô tả:** viết hướng dẫn cơ bản cho từng loại; 4x4 / 5x5 dùng reduction + parity.
- **Tiêu chí hoàn thành:** mọi thuật toán qua T19.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). 4×4 (3 bước, có OLL / PLL parity), 5×5 (3 bước), Pyraminx (2), Megaminx (2), Skewb (1), Square-1 (1), en + vi. Công thức Pyraminx / Skewb / Megaminx đã thử trên mô hình cubing.js; `R' D' R D` của Megaminx chỉ mô tả bằng chữ (cubing.js hiểu D khác). Công thức NxN qua T19; công thức puzzle khác chưa có kiểm chứng ngữ nghĩa tự động.

### Phần Nội dung — Giới thiệu, Bài báo, Blog, Video, Ảnh

#### T23. Trang Giới thiệu về Rubik `[OPUS]`
- **AC:** AC-28 · **Công sức:** 3 · **Phụ thuộc:** T4, T6
- **Lý do cần Opus:** nghiên cứu, tổng hợp nhiều nguồn, số liệu kỷ lục phải đúng.
- **Mô tả:** lịch sử (1974, Ernő Rubik), các loại cube, kỷ lục WCA hiện tại (dữ liệu JSON có `source`, `updatedAt`), speedcubing, giải đấu (link WCA); dựng trang theo M8.
- **Tiêu chí hoàn thành:** mọi số liệu có nguồn; khớp M8.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `/{lang}/about/` theo M8; `src/data/records.json` 8 kỷ lục (3×3, 4×4, 5×5, 6×6, 3BLD) có `source`, `checkedAt`; **đổi schema:** `date` không bắt buộc, thêm `competition`, `year` (nhiều nguồn không ghi ngày). Trang WCA không truy cập được tự động → số liệu lấy từ ruwix.com / Wikipedia, cần đối chiếu WCA (HD-8).

#### T24. Trang Bài báo và Blog `[SONNET]`
- **AC:** AC-29 · **Công sức:** 5 · **Phụ thuộc:** T4, T8
- **Mô tả:** danh sách, chi tiết, tag, phân trang, thời gian đọc, ảnh bìa, bài liên quan, RSS từng ngôn ngữ.
- **Tiêu chí hoàn thành:** khớp M9; RSS hợp lệ.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `/{lang}/{articles|blog}/` (9 bài / trang), `/page/N/`, `/tag/<thẻ>/`, chi tiết (thời gian đọc, ảnh bìa, bài liên quan theo thẻ), RSS `/{lang}/{articles|blog}/rss.xml` (`@astrojs/rss`).

#### T25. Trang Video và Thư viện ảnh `[SONNET]`
- **AC:** AC-30, AC-31 · **Công sức:** 3 · **Phụ thuộc:** T4
- **Mô tả:** component YouTube lite (ảnh thumbnail, bấm mới tải iframe youtube-nocookie); lọc theo chủ đề; gallery lưới + lightbox; mỗi ảnh ghi tác giả, nguồn, giấy phép.
- **Tiêu chí hoàn thành:** trang Video không tải iframe nào trước khi bấm; khớp M10.
- **Trạng thái:** ✅ Hoàn thành (2026-12-12, Opus 5.5). `/{lang}/videos/` (thumbnail, bấm mới tạo iframe youtube-nocookie, lọc chủ đề) và `/{lang}/gallery/` (Picture AVIF / WebP, lightbox dialog, tác giả + giấy phép). **Đổi schema video:** `durationSec`, `channelUrl`, `publishedAt` không bắt buộc; thêm `order`.

#### T26. Nội dung khởi đầu `[OPUS]`
- **AC:** AC-32 · **Công sức:** 5 · **Phụ thuộc:** T24, T25
- **Lý do cần Opus:** nghiên cứu nhiều nguồn, viết bài gốc không chép, kiểm quyền nhúng video và giấy phép ảnh.
- **Mô tả:** 10 bài báo (lịch sử, kỷ lục, khoa học về cube…), 10 blog (mẹo, review, bảo dưỡng cube…), chọn 20 video YouTube cho phép nhúng, 30 ảnh (tự render từ engine 3D hoặc giấy phép mở).
- **Tiêu chí hoàn thành:** đủ số lượng; mọi ảnh có giấy phép; mọi video nhúng được.
- **Trạng thái:** 🔄 Gần xong (2026-12-12, Opus 5.5). 10 bài báo + 10 blog (en + vi), 30 ảnh tự vẽ bằng engine 3D (giấy phép `own`), **19/20 video** — chỉ chọn video có mã YouTube lấy từ nguồn rõ ràng; còn thiếu 1 video. Chưa kiểm được quyền nhúng (máy ảo không vào được YouTube) → HD-9.

### Phần Mua sắm

#### T27. Thiết kế dữ liệu sản phẩm và quy tắc affiliate `[OPUS]`
- **AC:** AC-33, AC-34 · **Công sức:** 3 · **Phụ thuộc:** T1
- **Lý do cần Opus:** quy tắc chọn link theo khu vực nhiều điều kiện; yêu cầu tuân thủ của từng chương trình affiliate.
- **Mô tả:** schema `products` (tên, loại, thương hiệu, ảnh, mô tả, `links[]` với `store`, `region`, `url`, `affiliate`), hàm `pickLinks(locale)`, nội dung công bố affiliate.
- **Tiêu chí hoàn thành:** unit test `pickLinks` cho cả 18 ngôn ngữ.
- **Trạng thái:** ⬜ Chưa làm

#### T28. Trang Mua sắm và danh mục khởi đầu `[SONNET]`
- **AC:** AC-33, AC-34 · **Công sức:** 5 · **Phụ thuộc:** T4, T27
- **Mô tả:** trang theo M11, lọc loại / thương hiệu, card sản phẩm, nút "Xem tất cả nơi bán"; khoảng 30 sản phẩm (2x2–7x7, puzzle khác, phụ kiện: timer, thảm, dầu bôi trơn); link `rel="sponsored nofollow noopener"`, `target="_blank"`.
- **Tiêu chí hoàn thành:** khớp M11; đổi ngôn ngữ `vi` → link Shopee / Lazada / Tiki hiện trước.
- **Trạng thái:** ⬜ Chưa làm

### Phần nền tảng mở rộng

#### T29. Tìm kiếm toàn trang `[SONNET]`
- **AC:** AC-36 · **Công sức:** 3 · **Phụ thuộc:** T9, T24
- **Mô tả:** Pagefind chạy sau build, chỉ mục tách theo ngôn ngữ; ô tìm kiếm ở header mở hộp kết quả.
- **Tiêu chí hoàn thành:** tìm "CFOP" ở `/vi/` ra kết quả tiếng Việt; thử với `th`, `ja`, `zh-cn`.
- **Trạng thái:** ⬜ Chưa làm

#### T30. SEO `[SONNET]`
- **AC:** AC-10 · **Công sức:** 2 · **Phụ thuộc:** T8
- **Mô tả:** thẻ meta, ảnh Open Graph tự sinh theo tiêu đề, JSON-LD (Article, VideoObject, BreadcrumbList), `robots.txt`.
- **Tiêu chí hoàn thành:** công cụ kiểm tra dữ liệu có cấu trúc không báo lỗi.
- **Trạng thái:** ⬜ Chưa làm

#### T31. PWA `[SONNET]`
- **AC:** AC-37 · **Công sức:** 3 · **Phụ thuộc:** T13, T14
- **Mô tả:** manifest, icon, service worker cache sẵn Play và Timer, cache trang đã xem.
- **Tiêu chí hoàn thành:** tắt mạng → mở Play, Timer vẫn chạy.
- **Trạng thái:** ⬜ Chưa làm

#### T32. Bình luận và Cộng đồng `[SONNET]`
- **AC:** AC-35 · **Công sức:** 2 · **Phụ thuộc:** T24
- **Mô tả:** nhúng giscus dưới bài viết (đúng theme, đúng ngôn ngữ nếu giscus hỗ trợ), trang `/community/` dẫn tới Discussions.
- **Tiêu chí hoàn thành:** đọc bình luận không cần đăng nhập; đổi theme → giscus đổi theo.
- **Trạng thái:** ⬜ Chưa làm

#### T33. Trang pháp lý, Liên hệ, 404 `[OPUS]`
- **AC:** AC-38 · **Công sức:** 3 · **Phụ thuộc:** T4, T27
- **Lý do cần Opus:** xử lý dữ liệu và quyền riêng tư nhiều khu vực (GDPR, PDPA Singapore, Nghị định 13/2023 Việt Nam, yêu cầu công bố của Amazon Associates).
- **Mô tả:** viết Chính sách riêng tư, Điều khoản, Công bố affiliate, trang Liên hệ (email hoặc GitHub Issues, không form máy chủ), 404; banner cookie chỉ khi có dịch vụ đặt cookie. Ghi rõ đây là bản mẫu, không phải tư vấn pháp lý.
- **Tiêu chí hoàn thành:** khớp M12; không có banner cookie khi không dùng dịch vụ đặt cookie.
- **Trạng thái:** ⬜ Chưa làm

#### T34. Dịch toàn bộ sang 17 ngôn ngữ `[SONNET]`
- **AC:** AC-9, AC-12 · **Công sức:** 8 · **Phụ thuộc:** T3, T21, T22, T23, T26, T28, T33
- **Mô tả:** chạy quy trình T3 cho chuỗi UI và toàn bộ nội dung; sửa lỗi build nếu bản dịch làm hỏng MDX.
- **Tiêu chí hoàn thành:** `check-translations` báo 0 bản thiếu / lỗi thời; build thành công.
- **Trạng thái:** ⬜ Chưa làm

#### T35. Kiểm tra a11y, hiệu năng, dung lượng `[OPUS]`
- **AC:** AC-4, AC-5, AC-39 · **Công sức:** 3 · **Phụ thuộc:** T34
- **Lý do cần Opus:** tối ưu hiệu năng cần đo đạc và phân tích.
- **Mô tả:** Lighthouse CI cho trang chủ và một bài viết; kiểm tương phản 2 theme; điều hướng bàn phím; đo dung lượng `dist/`.
- **Tiêu chí hoàn thành:** 4 mục Lighthouse từ 90; `dist/` dưới 1 GB (mục tiêu dưới 500 MB).
- **Trạng thái:** ⬜ Chưa làm

### Phần đếm online

#### T36. Chốt phương án đếm online `[OPUS]`
- **AC:** AC-40 · **Công sức:** 2 · **Phụ thuộc:** —
- **Lý do cần Opus:** quyết định có đánh đổi lâu dài (chi phí, giới hạn, bảo trì).
- **Mô tả:** cập nhật bảng phương án (giới hạn dịch vụ có thể đã đổi), hỏi bạn chốt bằng popup, ghi quyết định vào mục Thiết kế.
- **Tiêu chí hoàn thành:** phương án được bạn chọn và ghi lại.
- **Trạng thái:** ❌ Bị chặn (chờ bạn chốt phương án)

#### T37. Làm bộ đếm online `[SONNET]`
- **AC:** AC-40 · **Công sức:** 3 · **Phụ thuộc:** T36, T9
- **Mô tả:** làm theo phương án đã chốt; hiển thị ở header; tự ẩn khi lỗi / vượt giới hạn; không gửi dữ liệu cá nhân.
- **Tiêu chí hoàn thành:** mở 3 tab → số tăng 3; đóng tab → số giảm trong thời gian dự kiến của phương án.
- **Trạng thái:** ❌ Bị chặn (chờ T36)

#### T38. Đối chiếu code với spec `[OPUS]`
- **AC:** AC-1 → AC-40 · **Công sức:** 2 · **Phụ thuộc:** mọi việc còn lại
- **Lý do cần Opus:** rà soát tìm sai lệch tinh vi giữa code và spec.
- **Mô tả:** so từng AC với code; thiếu thì thêm việc; khác spec thì hỏi bạn có tạo CR không.
- **Tiêu chí hoàn thành:** mọi AC có bằng chứng đạt trong `test.md`.
- **Trạng thái:** ⬜ Chưa làm

## Phát hiện thêm (chưa xử lý, cần bạn xác nhận)

- **Tên "Rubik A4" và nhãn hiệu:** "Rubik's" / "Rubik's Cube" là nhãn hiệu đã đăng ký của Spin Master. Dùng chữ "Rubik" trong tên trang và tên miền có thể gặp khiếu nại nhãn hiệu. Đây không phải tư vấn pháp lý; nên cân nhắc trước khi mua tên miền riêng. Trong nội dung, dùng "Rubik's Cube" như danh từ mô tả và không dùng logo chính thức.
- **Người dùng ở Trung Quốc đại lục:** YouTube, Google Fonts, Amazon thường không truy cập được, GitHub Pages có thể chậm. Đề xuất: font tự host (đã có trong thiết kế); với `zh-cn` hiện thêm link video Bilibili nếu có; cân nhắc CDN khác sau này.
- **Mockup có "Bảng xếp hạng", "Giải đấu online", "Login"** — đã bỏ theo câu trả lời 7.

## Rủi ro và rollback

| Rủi ro | Ảnh hưởng | Cách giảm |
|---|---|---|
| GitHub Pages không cho dùng làm site chủ yếu để bán hàng | Site có thể bị yêu cầu gỡ | Mua sắm chỉ là một mục phụ; không có giỏ hàng / thanh toán |
| Site build tối đa 1 GB, băng thông mềm 100 GB / tháng | 18 ngôn ngữ × nhiều trang + ảnh có thể phình | Ảnh dùng chung cho mọi ngôn ngữ, AVIF / WebP; video ở YouTube; đo ở T35 |
| Bản dịch máy kém ở ngôn ngữ ít dữ liệu (Tamil, Malay) | Người đọc hiểu sai | Bảng thuật ngữ; nhãn "Bản dịch máy"; mời cộng đồng góp ý qua Discussions |
| Pagefind tách từ tiếng Thái chưa tốt | Tìm kiếm tiếng Thái kém | Thử ở T29; nếu kém, tìm theo tiêu đề / tag cho `th` |
| Cube 3D nặng trên điện thoại yếu | Giật, nóng máy | InstancedMesh, dừng vẽ khi tab ẩn / ngoài màn hình, chọn chất lượng thấp tự động |
| Giới hạn dịch vụ đếm online thay đổi | Bộ đếm ngừng | Kiểm lại ở T36; bộ đếm tự ẩn khi lỗi |
| Kỷ lục WCA lỗi thời | Thông tin sai | Ghi ngày cập nhật; nhắc cập nhật định kỳ |

**Rollback:** mỗi lần deploy là một bản build tĩnh; quay lại bằng cách revert commit trên `main` (Actions tự deploy lại bản cũ).

## Git (bạn tự làm)

- Mỗi việc một nhánh `feat/001-tN-ten-viec`, merge vào `main` qua pull request; CI phải xanh trước khi merge.
- Gợi ý commit đầu tiên cho bộ Plan này: `docs: plan 001 rubik a4 website`.
