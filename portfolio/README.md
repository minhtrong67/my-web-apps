<div align="center">

<img src="docs/banner.png" alt="Minh Trong — Developer & Designer" width="100%" />

# Minh Trong · Portfolio

**A Material 3 Expressive developer portfolio — dynamic color, shape morphing and spring motion.**

[![SolidJS](https://img.shields.io/badge/SolidJS-2.0-2C4F7C?logo=solid&logoColor=white)](https://www.solidjs.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![pnpm](https://img.shields.io/badge/pnpm-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8?logo=pwa&logoColor=white)](#-pwa--seo)
[![EN · VI](https://img.shields.io/badge/i18n-EN%20%C2%B7%20VI-9c3358)](#-features)

[**Live site**](https://portfolio-minhtrong67.vercel.app) · [**Source**](https://github.com/minhtrong67/my-web-apps/tree/main/portfolio) · [**GitHub**](https://github.com/minhtrong67) · [**Report an issue**](https://github.com/minhtrong67/my-web-apps/issues)

</div>

---

## 📸 Preview

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/hero-dark.png" alt="Hero, dark theme" /><br /><sub><b>Dark</b> — morphing avatar, spring letters</sub></td>
    <td width="50%"><img src="docs/screenshots/hero-light.png" alt="Hero, light theme" /><br /><sub><b>Light</b> — same tokens, different roles</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/projects-dark.png" alt="Projects section" /><br /><sub><b>Projects</b> — four monorepos, cookie-shaped tiles</sub></td>
    <td width="50%"><img src="docs/screenshots/settings-light.png" alt="Appearance settings" /><br /><sub><b>Appearance</b> — colors, fonts, shapes, motion</sub></td>
  </tr>
</table>

<div align="center">
  <img src="docs/screenshots/mobile.png" alt="Mobile layouts" width="80%" /><br />
  <sub><b>Mobile</b> — bottom navigation bar, bottom-sheet settings</sub>
</div>

## ✨ Features

| | Feature | Details |
|---|---|---|
| 🎨 | **Material You color** | Pick a preset, a custom hue, or extract the color from your avatar, system accent or any image |
| 🪟 | **Two design styles** | Switch between Material 3 Expressive (default, optional frosted glass) and Microsoft Fluent (Mica, reveal highlight, Windows accent colors) |
| 🌗 | **Light · Dark · System** | Full M3 role tokens, 3 contrast levels, 9 palette styles |
| 🔷 | **Shape morphing** | 11 M3E shapes (cookie, sunny, burst, gem…) that morph with `clip-path` |
| 🌊 | **Spring motion** | CSS `linear()` springs, ripples, cursor glow, wavy scroll progress |
| 🔤 | **8 font choices** | Google Sans Flex (M3E default), Roboto Flex / Serif / Mono, Jakarta, Grotesk, Inter, System |
| 🧰 | **Tech logos** | Brand logos from Simple Icons, tinted to stay readable in light and dark |
| 🌐 | **EN · VI · System** | Language auto-detects from the browser and is saved |
| 🐙 | **Live GitHub data** | Stats, journey, activity and all repos from the public API, with cache and rate-limit fallback |
| 📱 | **Responsive** | Floating toolbar on desktop, bottom bar on mobile |
| ⚙️ | **Settings sheet** | Theme, color, font, corners, avatar shape, motion, density, text size |
| 📦 | **PWA** | Installable, offline fallback page, maskable icons |

## 🚀 Quick start

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm build      # production build → dist/client
pnpm check      # TypeScript check
pnpm serve      # preview the build
```

> Requires Node 20+ and pnpm.

## 🧩 Architecture

```mermaid
flowchart LR
  A[src/data/site.ts<br/>profile · repos · stack] --> C
  B[src/i18n.ts<br/>EN · VI] --> C
  S[src/settings.ts<br/>persisted signals] --> C
  G[services/github.ts<br/>cache + TTL] --> C
  C[App.tsx<br/>sections] --> D[styles.css<br/>M3 tokens]
  C --> E[shapes.ts<br/>clip-path morphs]
  S --> F[color.ts<br/>Material You]
```

<details>
<summary><b>📁 Project structure</b></summary>

```text
portfolio/
├── public/              icons, logo variants, manifest, service worker
├── scripts/gen-seo.mjs  writes robots.txt + sitemap.xml before each build
├── docs/                banner and screenshots used by this README
├── src/
│   ├── components/      Icon, Settings, Fab, Github
│   ├── data/site.ts     profile, repo links, tech stack  ← edit this
│   ├── services/        GitHub API client (cache, TTL, fallback)
│   ├── color.ts         dominant-color extraction (Material You)
│   ├── fonts.ts         font list, loaded on demand
│   ├── i18n.ts          EN / VI strings
│   ├── settings.ts      persisted appearance settings
│   ├── shapes.ts        M3E shape generator
│   ├── styles.css       tokens, shapes, motion, components
│   ├── App.tsx          page sections
│   └── Document.tsx     SEO meta, JSON-LD, early theme script
├── vercel.json          Vercel build settings and headers
└── vite.config.ts
```

</details>

## 🛠️ Customize

| I want to… | Edit |
|---|---|
| Change name, links, email, Discord | `src/data/site.ts` |
| Set the site URL (canonical, sitemap) | `VITE_SITE_URL` env var (see `.env.example`) |
| Add or change a repo card | `CATS` in `src/data/site.ts` |
| Edit tech stack groups | `STACK` in `src/data/site.ts` |
| Change any text (EN / VI) | `src/i18n.ts` |
| Change default colors or fonts | `src/styles.css`, `src/fonts.ts` |
| Add an icon | `src/components/Icon.tsx` |

### Appearance settings

Each design style has its own panel. Defaults: color from the avatar (Material You), frosted glass or Mica on, language follows the system.

| M3E design | Fluent design |
|---|---|
| Theme: Light · Dark · System | Choose your mode: Light · Dark · System |
| 21 seed colors, custom hue, Material You | 48 Windows 11 accent colors |
| 9 palettes, 3 contrast levels | — |
| Frosted glass, background shapes, cursor glow | Mica, reveal highlight, animation effects |
| 8 fonts, corner style, avatar shape | Segoe UI Variable · Cascadia Code · System, rounded corners |
| Motion, text size, density, language | Compact sizing, text size, language |

> **System color:** browsers only expose the OS accent color to installed web apps. Install the site as an app, or use **Pick from screen**.

## 🔍 PWA & SEO

| Area | What is included |
|---|---|
| **Meta** | Title, description, keywords, canonical, robots, theme-color (light and dark) |
| **Social** | Open Graph and Twitter Card with a 1200×630 image |
| **Structured data** | JSON-LD `Person` and `WebSite` |
| **Files** | `robots.txt`, `sitemap.xml`, `manifest.webmanifest` |
| **Icons** | SVG favicon, `favicon.ico`, Apple touch icon, 192 / 512 and maskable PWA icons |
| **Offline** | Service worker with an offline fallback page |
| **Brand** | `public/logo/` — symbol, light, dark, mono and wordmark SVGs, plus a 1024 px app icon |

## 🌍 Deploy to Vercel

This project lives in the `portfolio` folder of the [`my-web-apps`](https://github.com/minhtrong67/my-web-apps) monorepo. `vercel.json` already holds the build settings.

1. Open [vercel.com/new](https://vercel.com/new) and import **my-web-apps**.
2. Set **Root Directory** to `portfolio`.
3. Leave the rest as detected (framework **Vite**, output `dist/client`) and click **Deploy**.

| Setting | Value |
|---|---|
| Root Directory | `portfolio` |
| Install command | `pnpm install --frozen-lockfile` |
| Build command | `pnpm build` |
| Output directory | `dist/client` |
| Node.js | 20 or newer |

**Optional**

- **Custom domain:** add it in *Project → Settings → Domains*, then set the env var `VITE_SITE_URL=https://your-domain.com` so canonical, Open Graph and the sitemap use it. Without it, the Vercel production domain is used (currently `portfolio-minhtrong67.vercel.app`).
- **Monorepo builds:** the project is skipped when nothing inside `portfolio/` changed (`ignoreCommand` in `vercel.json`).
- **CLI:** `cd portfolio && vercel --prod`.

Caching and security headers (immutable assets, no-cache service worker, `nosniff`, referrer policy) are set in `vercel.json`.

## 🤝 Credits

- Design language: [Material 3 Expressive](https://m3.material.io) and Fluent Design
- Logos: [Simple Icons](https://simpleicons.org) (CC0)
- Typeface: Google Sans Flex, the M3E-era Google typeface
- Built with help from **Claude Sonnet 5.5** by [Anthropic](https://www.anthropic.com/claude)

<div align="center"><sub>Designed and built by Minh Trong · <a href="https://github.com/minhtrong67">@minhtrong67</a> · Discord: <code>gnort67</code></sub></div>
