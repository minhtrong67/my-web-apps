<div align="center">
<img src="public/favicon.svg" width="96" alt="Wallshelf logo">

# Wallshelf

**An open-source laptop wallpaper gallery built with Material 3 Expressive.**

![React](https://img.shields.io/badge/React-20232a?style=for-the-badge&logo=react&logoColor=61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8) ![Firebase](https://img.shields.io/badge/Firebase-DD2C00?style=for-the-badge&logo=firebase&logoColor=white) ![Material Design 3](https://img.shields.io/badge/Material_Design_3-757575?style=for-the-badge&logo=materialdesign&logoColor=white) ![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white)

![License: MIT](https://img.shields.io/badge/License-MIT-8e4ec6?style=flat-square) ![PRs welcome](https://img.shields.io/badge/PRs-welcome-2e7d32?style=flat-square)
</div>

## 📸 Screenshots
| Home | Categories |
| :---: | :---: |
| ![Home](screenshots/home.png) | ![Categories](screenshots/categories.png) |
| **Viewer** | **Settings** |
| ![Viewer](screenshots/viewer.png) | ![Settings](screenshots/settings.png) |

<sub>Captured offline with generated placeholder art.</sub>

## ✨ Features
| | |
| --- | --- |
| 🎨 **Material You** | Dynamic color from a seed, a wallpaper or the device accent |
| 🖼️ **Gallery** | Search, 20 categories, favorites, trending, view and download counts |
| 💻 **Previews** | Laptop, desktop, tablet and phone frames |
| 🔐 **Admin** | Google sign-in, upload with progress, rename and delete |
| 📱 **Responsive** | Sidebar on desktop, dock and drawer on mobile |

## 🚀 Quick start
```bash
pnpm install
cp .env.example .env   # fill in your Firebase and imgbb keys
pnpm dev
```

## ⚙️ Setup
1. **Firebase Authentication**: enable Google and add your domain to Authorized domains.
2. **Firestore**: create a database.
3. **Admin email**: change it in `src/firebase.ts` and `firestore.rules`.
4. **Deploy rules**: `pnpm dlx firebase-tools deploy --only firestore:rules --project <your-project-id>`
5. **Build**: `pnpm build`, then host `dist/` and set the same environment variables on your host.

## 🗂️ Structure
```text
src/          React app (pages, components, theme)
public/       Icons and web manifest
scripts/      Screenshot capture
screenshots/  README images
```

To retake screenshots from your own data, run `pnpm dev`, then:
```bash
pnpm add -D playwright && pnpm exec playwright install chromium
node scripts/screenshots.mjs
```

## 🔒 Security notes
`VITE_*` variables are bundled into the client. Firebase web keys are meant to be public (access is controlled by rules). The imgbb key can be read by visitors, so use a serverless proxy for a public deployment. Never commit `.env`.

## 🤝 Credits
Created by **gnort67**, with AI support from **Claude Sonnet 5.6**. Sample photos are loaded from [Unsplash](https://unsplash.com).

## 📄 License
[MIT](LICENSE)
