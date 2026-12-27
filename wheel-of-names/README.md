<div align="center">

<img src="./docs/banner.jpg" alt="Vòng Quay — Wheel of Names Banner" width="100%" />

# Vòng Quay — Wheel of Names

**Ứng dụng vòng quay chọn tên & quay số ngẫu nhiên mượt mà 60fps, giàu tính năng, thiết kế chuẩn studio — sẵn sàng deploy lên Vercel.**

[![React 19](https://img.shields.io/badge/React-19-149ECA?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Lucide Icons](https://img.shields.io/badge/Lucide-Icons-F56565?style=for-the-badge&logo=lucide&logoColor=white)](https://lucide.dev/)
[![Vercel Ready](https://img.shields.io/badge/Vercel-Ready-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

[![License: MIT](https://img.shields.io/badge/License-MIT-0D9488?style=flat-square)](#-giấy-phép)
[![Zero Backend](https://img.shields.io/badge/Architecture-100%25_Client--Side-E14D2A?style=flat-square)](#-kiến-trúc-hệ-thống)
[![Bilingual](https://img.shields.io/badge/Ngôn_ngữ-Tiếng_Việt_%7C_English-F59E0B?style=flat-square)](#-tính-năng-nổi-bật)
[![Audio](https://img.shields.io/badge/Sound-Web_Audio_API_Synth-2563EB?style=flat-square)](#-tính-năng-nổi-bật)

<p>
  <a href="#-giao-diện-thực-tế"><strong>Xem trước</strong></a> ·
  <a href="#-tính-năng-nổi-bật"><strong>Tính năng</strong></a> ·
  <a href="#-bảng-màu-tích-hợp"><strong>Bảng màu</strong></a> ·
  <a href="#-kiến-trúc-hệ-thống"><strong>Kiến trúc</strong></a> ·
  <a href="#-phím-tắt"><strong>Phím tắt</strong></a> ·
  <a href="#-cài-đặt--chạy-local"><strong>Cài đặt</strong></a> ·
  <a href="#-deploy-lên-vercel"><strong>Deploy Vercel</strong></a>
</p>

</div>

---

## Giao diện thực tế

<div align="center">
  <img src="./docs/preview-dark.png" alt="Giao diện Vòng Quay Dark Mode với danh sách chi tiết có tỷ trọng" width="96%" />
  <br />
  <sub><em>Giao diện Dark Mode thực tế — Vòng quay Canvas HiDPI, kim chỉ đổi màu theo múi đang trỏ, cùng trình quản lý danh sách chi tiết có tỷ trọng, ẩn/hiện và chọn màu riêng.</em></sub>
</div>

> **Điểm nhấn thiết kế:** Giao diện hỗ trợ chuyển đổi tức thì giữa **Light Mode** (nền giấy ấm `#FAF8F4`, mực than `#18181B`, điểm nhấn đỏ son `#E14D2A`) và **Dark Mode** (obsidian ấm `#121214`), sử dụng font **Be Vietnam Pro** chuẩn dấu tiếng Việt kết hợp **JetBrains Mono** cho bộ đếm và xác suất.

---

## Tính năng nổi bật

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Engine Vòng Quay Vật Lý 60fps</h3>
      <ul>
        <li>Render bằng <strong>HTML5 Canvas HiDPI</strong> sắc nét trên màn hình Retina và máy chiếu.</li>
        <li><strong>Kim chỉ (flapper)</strong> bật nảy theo tốc độ thực tế mỗi khi cắt qua vạch chia múi.</li>
        <li><strong>Tự động cân bằng độ tương phản chữ</strong> (đen/trắng theo độ sáng WCAG từng màu nền).</li>
        <li><strong>Tooltip xác suất trực tiếp</strong> khi rê chuột vào từng múi quay.</li>
        <li>Hỗ trợ <strong>tự chọn vị trí kim chỉ</strong> (3 giờ hoặc 12 giờ), xoay chậm khi chờ, và tải ảnh/logo tâm vòng quay.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Âm Thanh & Hiệu Ứng (Zero Asset)</h3>
      <ul>
        <li>Tổng hợp âm thanh trực tiếp bằng <strong>Web Audio API</strong> — không cần tải file MP3 ngoài, chạy mượt ngay cả khi offline.</li>
        <li><strong>3 kiểu âm tích tắc</strong> khi quay: Tích tắc chuẩn, Gõ gỗ cơ học, Nhẹ nhàng (+ Tắt tiếng).</li>
        <li><strong>4 âm thanh chiến thắng</strong>: Khúc khải hoàn, Chuông pha lê, Chuông lễ hội, Vỗ tay chúc mừng.</li>
        <li><strong>Pháo giấy vật lý (Confetti Canvas)</strong> bắn từ 3 hướng với 2 mức độ: Nhẹ nhàng & Bùng nổ, nằm sau thẻ kết quả để tên người thắng luôn rõ nét.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Quản Lý Danh Sách Chuyên Sâu</h3>
      <ul>
        <li><strong>2 chế độ chỉnh sửa</strong>: <em>Văn bản</em> (1 dòng / 1 mục, dán nhanh từ Excel/Sheets) & <em>Chi tiết</em> (chỉnh từng mục).</li>
        <li><strong>Tỷ trọng (Weight 1× – 20×)</strong> giúp tùy chỉnh xác suất trúng linh hoạt.</li>
        <li><strong>Ẩn/hiện tạm thời</strong>, chọn <strong>màu riêng</strong> cho từng múi, nhân bản, tìm kiếm nhanh.</li>
        <li>Toolbar thao tác 1 chạm: <strong>Xáo trộn</strong>, <strong>Sắp xếp A–Z / Z–A</strong>, <strong>Lọc trùng</strong>, <strong>Nhập file <code>.txt</code> / <code>.csv</code></strong>, <strong>Xóa có xác nhận</strong>.</li>
        <li>Hỗ trợ đầy đủ <strong>Hoàn tác / Làm lại</strong> (<code>Ctrl+Z</code> / <code>Ctrl+Y</code>).</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>Kết Quả, Lưu Trữ & Chia Sẻ</h3>
      <ul>
        <li><strong>Chế độ loại trừ dần</strong>: tự động xóa hoặc ẩn mục sau khi trúng (hoặc bấm trực tiếp trong modal kết quả).</li>
        <li><strong>Lịch sử lượt quay</strong> kèm số lượt, giờ quay, tỷ lệ trúng, nút <strong>Khôi phục</strong>, sao chép & <strong>xuất file CSV</strong> (UTF-8 chuẩn Excel).</li>
        <li><strong>Bộ sưu tập nhiều vòng quay</strong> tự động lưu vào <code>localStorage</code>, hỗ trợ tạo mới, nhân bản, <strong>xuất / nhập JSON backup</strong>.</li>
        <li><strong>Chia sẻ bằng liên kết URL</strong> (mã hóa UTF-8 Base64URL ngay trên hash <code>#share=...</code>) — không cần database!</li>
        <li><strong>8 mẫu vòng quay sẵn</strong>, <strong>song ngữ VI / EN</strong> và <strong>chế độ trình chiếu toàn màn hình</strong>.</li>
      </ul>
    </td>
  </tr>
</table>

---

## Bảng màu tích hợp

8 bảng màu tuyển chọn sẵn + trình **Tự chọn màu riêng** (thêm/xóa/pick mã hex không giới hạn):

| Bảng màu | Tên EN | Dải màu xem trước | Phong cách |
| :--- | :--- | :--- | :--- |
| **Studio Kinh Điển** | Editorial Classic | ![#E14D2A](https://img.shields.io/badge/-%E2%96%88-E14D2A?style=flat-square)![#F59E0B](https://img.shields.io/badge/-%E2%96%88-F59E0B?style=flat-square)![#0D9488](https://img.shields.io/badge/-%E2%96%88-0D9488?style=flat-square)![#2563EB](https://img.shields.io/badge/-%E2%96%88-2563EB?style=flat-square)![#E11D48](https://img.shields.io/badge/-%E2%96%88-E11D48?style=flat-square)![#15803D](https://img.shields.io/badge/-%E2%96%88-15803D?style=flat-square) | Tươi sáng, độ tương phản cao |
| **Đất Nung Ấm** | Warm Terracotta | ![#C2410C](https://img.shields.io/badge/-%E2%96%88-C2410C?style=flat-square)![#D97706](https://img.shields.io/badge/-%E2%96%88-D97706?style=flat-square)![#65A30D](https://img.shields.io/badge/-%E2%96%88-65A30D?style=flat-square)![#0F766E](https://img.shields.io/badge/-%E2%96%88-0F766E?style=flat-square)![#B45309](https://img.shields.io/badge/-%E2%96%88-B45309?style=flat-square)![#9A3412](https://img.shields.io/badge/-%E2%96%88-9A3412?style=flat-square) | Tông gốm mộc, ấm áp |
| **Gió Biển** | Ocean Breeze | ![#0369A1](https://img.shields.io/badge/-%E2%96%88-0369A1?style=flat-square)![#0891B2](https://img.shields.io/badge/-%E2%96%88-0891B2?style=flat-square)![#0D9488](https://img.shields.io/badge/-%E2%96%88-0D9488?style=flat-square)![#2563EB](https://img.shields.io/badge/-%E2%96%88-2563EB?style=flat-square)![#0284C7](https://img.shields.io/badge/-%E2%96%88-0284C7?style=flat-square)![#14B8A6](https://img.shields.io/badge/-%E2%96%88-14B8A6?style=flat-square) | Xanh dương dịu mắt, hiện đại |
| **Pastel Nhẹ Nhàng** | Soft Pastel | ![#FCA5A5](https://img.shields.io/badge/-%E2%96%88-FCA5A5?style=flat-square)![#FCD34D](https://img.shields.io/badge/-%E2%96%88-FCD34D?style=flat-square)![#86EFAC](https://img.shields.io/badge/-%E2%96%88-86EFAC?style=flat-square)![#93C5FD](https://img.shields.io/badge/-%E2%96%88-93C5FD?style=flat-square)![#FDBA74](https://img.shields.io/badge/-%E2%96%88-FDBA74?style=flat-square)![#5EEAD4](https://img.shields.io/badge/-%E2%96%88-5EEAD4?style=flat-square) | Thân thiện cho lớp học |
| **Cam Chanh Tươi** | Citrus Pop | ![#F97316](https://img.shields.io/badge/-%E2%96%88-F97316?style=flat-square)![#EAB308](https://img.shields.io/badge/-%E2%96%88-EAB308?style=flat-square)![#84CC16](https://img.shields.io/badge/-%E2%96%88-84CC16?style=flat-square)![#10B981](https://img.shields.io/badge/-%E2%96%88-10B981?style=flat-square)![#EF4444](https://img.shields.io/badge/-%E2%96%88-EF4444?style=flat-square)![#06B6D4](https://img.shields.io/badge/-%E2%96%88-06B6D4?style=flat-square) | Năng lượng cao cho sự kiện |
| **Rừng Xanh Sage** | Forest Sage | ![#166534](https://img.shields.io/badge/-%E2%96%88-166534?style=flat-square)![#4D7C0F](https://img.shields.io/badge/-%E2%96%88-4D7C0F?style=flat-square)![#0F766E](https://img.shields.io/badge/-%E2%96%88-0F766E?style=flat-square)![#CA8A04](https://img.shields.io/badge/-%E2%96%88-CA8A04?style=flat-square)![#15803D](https://img.shields.io/badge/-%E2%96%88-15803D?style=flat-square)![#D97706](https://img.shields.io/badge/-%E2%96%88-D97706?style=flat-square) | Tự nhiên, thư thái, tinh tế |
| **Hoàng Hôn San Hô** | Sunset Coral | ![#BE123C](https://img.shields.io/badge/-%E2%96%88-BE123C?style=flat-square)![#E11D48](https://img.shields.io/badge/-%E2%96%88-E11D48?style=flat-square)![#EA580C](https://img.shields.io/badge/-%E2%96%88-EA580C?style=flat-square)![#D97706](https://img.shields.io/badge/-%E2%96%88-D97706?style=flat-square)![#F43F5E](https://img.shields.io/badge/-%E2%96%88-F43F5E?style=flat-square)![#F97316](https://img.shields.io/badge/-%E2%96%88-F97316?style=flat-square) | Rực rỡ khi trình chiếu lớn |
| **Tối Giản Đen Trắng** | Monochrome Print | ![#18181B](https://img.shields.io/badge/-%E2%96%88-18181B?style=flat-square)![#E4E4E7](https://img.shields.io/badge/-%E2%96%88-E4E4E7?style=flat-square)![#3F3F46](https://img.shields.io/badge/-%E2%96%88-3F3F46?style=flat-square)![#F4F4F5](https://img.shields.io/badge/-%E2%96%88-F4F4F5?style=flat-square)![#27272A](https://img.shields.io/badge/-%E2%96%88-27272A?style=flat-square)![#52525B](https://img.shields.io/badge/-%E2%96%88-52525B?style=flat-square) | Phong cách tạp chí tối giản |

---

## Kiến trúc hệ thống

### Luồng dữ liệu & Module

```mermaid
flowchart LR
    subgraph Input["Đầu vào & Lưu trữ"]
        A["EntryPanel<br/>(Text / List / CSV / TXT)"]
        B["localStorage &<br/>URL #share=..."]
        C["Presets &<br/>CustomizeModal"]
    end

    subgraph Core["Engine Vòng Quay"]
        D["Weighted Slice Calculator<br/>(Tỷ trọng & WCAG Contrast)"]
        E["WheelCanvas 60fps<br/>(HiDPI + Ease-Out Quintic)"]
        F["Web Audio Synth<br/>(Tick / Fanfare / Chime / Bell)"]
    end

    subgraph Output["Kết quả & Phản hồi"]
        G["ConfettiOverlay<br/>(Physics Canvas)"]
        H["WinnerModal<br/>(Remove / Hide / Spin Again)"]
        I["Results Log<br/>(Copy / Export CSV / Restore)"]
    end

    A --> D
    B --> D
    C --> D
    D --> E
    E -->|"Cắt qua vạch chia"| F
    E -->|"Dừng quay tại góc kim"| H
    E --> G
    H --> I
    I -.->|"Khôi phục mục"| A
```

### Quy trình chọn người thắng minh bạch

```mermaid
sequenceDiagram
    actor U as Người dùng
    participant W as WheelCanvas
    participant A as Web Audio API
    participant C as ConfettiOverlay
    participant M as WinnerModal

    U->>W: Nhấn QUAY / Space
    W->>W: Sinh góc đích ngẫu nhiên (5–10+ vòng)
    loop Mỗi khung hình (60fps)
        W->>W: Tính góc theo easeOutQuintic
        alt Kim cắt sang múi mới
            W->>A: playTick(type, volume, speedRatio)
            W->>W: Bật kim chỉ (flapperAngle)
        end
    end
    W->>W: Đọc chính xác múi nằm dưới góc kim chỉ
    W->>A: playWin(winSound, volume)
    W->>C: Kích hoạt pháo giấy vật lý (z-42)
    W->>M: Mở thẻ kết quả (z-45) + ghi lịch sử
```

---

## Cấu trúc thư mục

```text
wheel-of-names/
├── docs/
│   ├── banner.jpg               # Banner minh họa cho README
│   └── preview-dark.png         # Ảnh chụp màn hình thực tế Dark Mode
├── public/
│   ├── favicon.svg              # Favicon vòng quay vector
│   └── og-preview.jpg           # Ảnh Open Graph khi chia sẻ MXH
├── src/
│   ├── components/
│   │   ├── ConfettiOverlay.tsx  # Pháo giấy vật lý Canvas (z-42)
│   │   ├── CustomizeModal.tsx   # Studio tùy chỉnh: Khi quay / Sau khi quay / Giao diện
│   │   ├── EntryPanel.tsx       # Panel Danh sách (Text & Chi tiết) + Lịch sử Kết quả
│   │   ├── Header.tsx           # Thanh điều hướng gọn 1 dòng + sửa tên vòng quay
│   │   ├── PresetsModal.tsx     # Thư viện 8 mẫu vòng quay sẵn
│   │   ├── SavedWheelsModal.tsx # Quản lý nhiều vòng quay + Import/Export JSON
│   │   ├── ShareModal.tsx       # Tạo & sao chép liên kết chia sẻ UTF-8
│   │   ├── Toast.tsx            # Thông báo trạng thái nổi tinh tế
│   │   ├── WheelCanvas.tsx      # Engine vẽ vòng quay HiDPI, vật lý quay & kim chỉ
│   │   └── WinnerModal.tsx      # Thẻ thông báo người thắng (z-45)
│   ├── constants/
│   │   ├── i18n.ts              # Từ điển song ngữ Tiếng Việt / English
│   │   ├── palettes.ts          # 8 bảng màu studio tuyển chọn
│   │   └── presets.ts           # Dữ liệu mẫu vòng quay VI / EN
│   ├── types/
│   │   └── wheel.ts             # Định nghĩa toàn bộ TypeScript interfaces
│   ├── utils/
│   │   ├── audio.ts             # Web Audio API synth engine (không cần file mp3)
│   │   ├── color.ts             # Tính độ sáng WCAG & chuyển sắc màu
│   │   ├── share.ts             # Base64URL UTF-8 encoder/decoder & xuất CSV/TXT
│   │   └── storage.ts           # Đọc/ghi localStorage an toàn
│   ├── App.tsx                  # Điều phối state, phím tắt & layout responsive
│   ├── index.css                # Tailwind CSS v4 + design tokens Light/Dark
│   └── main.tsx                 # Điểm khởi chạy React 19
├── index.html                   # Meta SEO, Open Graph & Be Vietnam Pro font
├── vercel.json                  # Cấu hình SPA rewrites, cache & security headers
└── vite.config.ts               # Vite 8 + @tailwindcss/vite + tách bundle chunks
```

---

## Phím tắt

| Phím tắt | Chức năng | Ghi chú |
| :---: | :--- | :--- |
| <kbd>Space</kbd> | Quay vòng quay / Quay tiếp | Hoạt động khi không đang gõ chữ |
| <kbd>Ctrl</kbd> + <kbd>Enter</kbd> | Quay từ bất kỳ đâu | Kể cả khi đang nhập trong ô danh sách |
| <kbd>F</kbd> | Bật / tắt chế độ trình chiếu | Phóng lớn tối đa cho lớp học / sự kiện |
| <kbd>M</kbd> | Tắt / bật âm thanh nhanh | Ghi nhớ mức âm lượng trước đó |
| <kbd>S</kbd> | Xáo trộn danh sách | Thuật toán Fisher–Yates ngẫu nhiên đều |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Hoàn tác danh sách | Lưu tới 30 bước lịch sử |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> | Làm lại danh sách | Hoặc <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> |
| <kbd>Esc</kbd> | Đóng hộp thoại / Thoát trình chiếu | Đóng theo thứ tự ưu tiên từ trên xuống |

---

## Cài đặt & Chạy Local

**Yêu cầu:** Node.js `>= 18` và `pnpm`.

```bash
# 1. Di chuyển vào thư mục dự án
cd wheel-of-names

# 2. Cài đặt thư viện
pnpm install

# 3. Khởi chạy môi trường dev (mặc định: http://localhost:5173)
pnpm dev
```

### Các lệnh có sẵn

| Lệnh | Mô tả |
| :--- | :--- |
| `pnpm dev` | Chạy Vite dev server có Hot Module Replacement |
| `pnpm build` | Kiểm tra TypeScript (`tsc -b`) và build production vào `dist/` |
| `pnpm preview` | Xem thử bản build production ngay trên máy local |
| `pnpm lint` | Kiểm tra chất lượng mã nguồn với ESLint |

### Kết quả build production (tham khảo)

| Chunk | Kích thước | Gzip |
| :--- | ---: | ---: |
| `index.html` | `1.98 kB` | `0.98 kB` |
| `index-*.css` (Tailwind v4) | `39.05 kB` | `7.85 kB` |
| `icons-*.js` (Lucide) | `21.15 kB` | `7.97 kB` |
| `index-*.js` (App logic) | `104.80 kB` | `29.00 kB` |
| `react-vendor-*.js` (React 19) | `210.15 kB` | `65.46 kB` |

---

## Deploy lên Vercel

Dự án đã cấu hình sẵn tệp [`vercel.json`](./vercel.json) cho **pnpm** với:
- **Install Command:** `pnpm install --frozen-lockfile`
- **SPA rewrites** về `/index.html`
- **Cache-Control immutable (1 năm)** cho toàn bộ static bundles trong `/assets/`
- **Security headers** (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`)
- **Không cần biến môi trường (`.env`)** — deploy phát chạy ngay!

### Cách 1: Deploy qua GitHub + Vercel Dashboard (Khuyên dùng)

1. Push thư mục `wheel-of-names` lên một repository GitHub mới.
2. Truy cập [vercel.com/new](https://vercel.com/new) và chọn repository vừa tạo.
3. Vercel sẽ tự động nhận diện từ `pnpm-lock.yaml` & `vercel.json`:
   - **Framework Preset:** `Vite`
   - **Install Command:** `pnpm install --frozen-lockfile`
   - **Build Command:** `pnpm build`
   - **Output Directory:** `dist`
4. Nhấn **Deploy** và nhận URL HTTPS sau ~20 giây!

### Cách 2: Deploy trực tiếp bằng Vercel CLI

```bash
# Cài đặt Vercel CLI (nếu chưa có)
pnpm add -g vercel

# Deploy bản preview
vercel

# Deploy thẳng bản production
vercel --prod
```

---

## Câu hỏi thường gặp

<details>
<summary><strong>1. Vòng quay có bị can thiệp hay thiên vị kết quả không?</strong></summary>
<br />
Không. Mỗi lần nhấn quay, engine sinh ngẫu nhiên một góc quay đích cộng thêm <code>5–10+</code> vòng tròn đầy đủ, mô phỏng giảm tốc tự nhiên bằng đường cong <code>easeOutQuintic</code>. Người chiến thắng được xác định trung thực từ <strong>chính góc thực tế nằm ngay dưới kim chỉ khi vòng quay dừng lại</strong>.
</details>

<details>
<summary><strong>2. Liên kết chia sẻ (Share Link) hoạt động thế nào khi không có Backend?</strong></summary>
<br />
Toàn bộ tiêu đề, danh sách mục, tỷ trọng, màu riêng và bảng màu được nén JSON và mã hóa <strong>UTF-8 Base64URL</strong> đặt trong URL hash (<code>#share=...</code>). Dữ liệu không hề gửi lên máy chủ nào và được mở ngay trên trình duyệt người nhận. <em>(Ảnh logo tùy chỉnh tải từ máy không được nhúng vào URL để giữ đường dẫn gọn nhẹ.)</em>
</details>

<details>
<summary><strong>3. Có thể nhập danh sách học sinh / khách mời từ Excel hoặc Google Sheets không?</strong></summary>
<br />
Có! Bạn có thể <strong>copy cột tên từ Excel/Google Sheets rồi dán trực tiếp</strong> vào tab <em>Văn bản</em>, hoặc bấm biểu tượng <strong>Nhập file</strong> để tải tệp <code>.txt</code> / <code>.csv</code>.
</details>

<details>
<summary><strong>4. Dữ liệu vòng quay của tôi có bị mất khi tải lại trang không?</strong></summary>
<br />
Không. Mọi vòng quay, cài đặt giao diện, ngôn ngữ và lịch sử quay đều tự động lưu vào <code>localStorage</code> của trình duyệt. Bạn cũng có thể bấm <strong>Bộ sưu tập → Xuất JSON</strong> để sao lưu hoặc chuyển sang thiết bị khác.
</details>

---

## Giấy phép

Phát hành theo giấy phép **MIT** — tự do sử dụng, chỉnh sửa và triển khai cho mục đích cá nhân, giáo dục và thương mại.

<div align="center">
  <sub>Được xây dựng với <strong>React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Lucide Icons</strong></sub>
</div>
