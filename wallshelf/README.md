# Wallshelf

React, TypeScript, Vite, Tailwind CSS v4, Firebase, component M3E tự viết, Material Color Utilities.

## Chạy
    pnpm install
    pnpm dev

## Cấu hình Firebase Console
1. Authentication: bật provider Google, thêm domain deploy vào Authorized domains.
2. Firestore Database: tạo database.
3. Deploy rules: `pnpm dlx firebase-tools deploy --only firestore:rules --project medical-7abfd`
   (lệnh này ghi đè toàn bộ rules hiện có của project).

## Deploy
`pnpm build`, thư mục `dist`. Trên Vercel/hosting khác, khai báo lại các biến trong `.env`.

## Bảo mật
Biến `VITE_*` nằm trong bundle phía trình duyệt. `.env` chỉ giữ key khỏi Git.
Firebase key được phép công khai (quyền do rules quyết định), còn imgbb key thì người khác có thể lấy được.
