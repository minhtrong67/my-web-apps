<div align="center">

<img src="public/icons/icon-192.png" alt="Expenser" width="96" />

# Expenser

**A fast, open-source personal expense tracker with a Material 3 Expressive interface.**

[![Live demo](https://img.shields.io/badge/Live%20demo-expenser--eight.vercel.app-2E7D32?style=for-the-badge&logo=vercel&logoColor=white)](https://expenser-eight.vercel.app/)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFCA28?logo=firebase&logoColor=black)
![PWA](https://img.shields.io/badge/PWA-ready-5A0FC8?logo=pwa&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-2E7D32)

![Expenser overview](screenshots/image01.png)

</div>

## Contents

[Overview](#overview) · [Screenshots](#screenshots) · [Features](#features) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [Scripts](#scripts) · [Project structure](#project-structure) · [Data model](#data-model) · [Deployment](#deployment) · [Credits](#credits) · [License](#license)

## Overview

Expenser records income and expenses in a few taps, tracks multiple wallets, visualises spending and exports reports. It is built for one-handed use on a phone, installs as a PWA and keeps working offline.

- **Material 3 Expressive** – rounded shapes, spring motion, light / dark / system mode and a theme colour that follows your device by default (or pick your own).
- **Fast entry** – type `2` and tap a suggestion such as `20.000` or `200.000`.
- **Bilingual** – English, Vietnamese, or follow the system language.
- **Offline-first** – installable PWA; Firestore caches data and syncs when you are back online.

## Screenshots

| | |
| :---: | :---: |
| ![Transactions](screenshots/image02.png)<br/>**Transactions** | ![Statistics](screenshots/image03.png)<br/>**Statistics** (dark) |
| ![Cafe shops](screenshots/image04.png)<br/>**Cafe shops** (dark) | ![Settings](screenshots/image05.png)<br/>**Settings** (dark) |

<p align="center">
  <img src="screenshots/image06.png" alt="Overview on mobile" height="420" />
  &nbsp;&nbsp;
  <img src="screenshots/image07.png" alt="Settings on mobile" height="420" />
</p>

## Features

| Area | What you get |
| --- | --- |
| **Overview** | Balance, monthly income and expenses vs. last month, spending by category, recent transactions, wallet balances. |
| **Transactions** | List grouped by day or a monthly calendar; search, filter, sort; swipe right to edit, left to delete (no edit/delete icons on cards). |
| **Categories & wallets** | Custom emoji and colour; tap a card, then drag it to reorder (categories, cafe shops, drinks); transfers between wallets; balances update automatically. |
| **Statistics** | Today / week / month / year / all time, income vs. expense, category breakdown; export the period report as a PNG image or CSV. |
| **Cafe shops** | Grid or list view; filters (rating, has map link, has photo); sort by your own order, name, visits or rating. |
| **Cafe recap** | Log cafe visits with shop, drink and photo; stats by time of day, drink and shop; Google Maps links. |
| **Settings** | Language (English / Tiếng Việt / System), light / dark / system mode, theme colour (preset, custom or **Auto** from your device), text size, full data export and import. |
| **Backup** | Export **all** data as one JSON or CSV file. Import JSON or CSV; existing data is kept and duplicates are skipped. Statistics can also export a PNG report. |

## Tech stack

React 19 · Vite 8 · Tailwind CSS 3 · React Router 7 · Firebase Auth + Firestore · Recharts · [`@m3e/web`](https://github.com/matraic/m3e) (Material 3 Expressive web components: buttons, FAB, button groups, tabs, filter chips, dialog, form fields, navigation bar, wavy progress, loading indicator) · vite-plugin-pwa · system UI font · Material 3 tokens generated with `@material/material-color-utilities`.

## Getting started

**Requirements:** Node.js 20.19+ and [pnpm](https://pnpm.io/installation) 9+.

```bash
# 1. Install dependencies
pnpm install

# 2. Configure environment
cp .env.example .env     # then fill in your Firebase (and optional imgbb) values

# 3. Run the dev server
pnpm dev
```

### Firebase setup

1. Create a project in the [Firebase console](https://console.firebase.google.com/) and add a **Web app**.
2. Enable **Authentication** → Email/Password and Google.
3. Create a **Firestore** database and publish the rules from [`firestore.rules`](firestore.rules).
4. Copy the web app config into `.env`.

`VITE_IMGBB_API_KEY` is optional and only needed for cafe photo uploads. Every `VITE_*` value is bundled into the client, so never put secrets there.

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build into `dist/` |
| `pnpm preview` | Preview the production build |
| `pnpm lint` | Lint with oxlint |
| `pnpm i18n:check` | Verify English and Vietnamese keys match |
| `pnpm gen:theme` | Regenerate the Material 3 colour tokens |

## Project structure

```text
src/
├─ components/     Feature components, charts, layout (sidebar, top bar, bottom nav) and ui/ primitives
├─ contexts/       Auth, data (Firestore) and settings providers
├─ hooks/          PWA install, persisted state, SEO, chart theme, …
├─ i18n/           en.js and vi.js dictionaries
├─ pages/          One file per route
├─ routes/         Protected / public route guards
├─ theme/          Material 3 colour tokens and accent handling
└─ utils/          Formatting, backup (JSON/CSV), reports, notifications
public/            Icons, favicon, manifest assets, robots.txt, sitemap.xml
```

## Data model

Everything lives under `users/{uid}/` in Firestore:

| Collection | Purpose |
| --- | --- |
| `transactions` | Income, expense and transfer records |
| `categories` | Name, type, emoji, colour, order |
| `wallets` | Name, icon, colour, balance |
| `cafeShops`, `cafeDrinks`, `cafeLogs` | Cafe recap data |

## Deployment

The app is a static SPA. On **Vercel** or **Netlify** set the same `VITE_*` variables, use `pnpm build` as the build command and `dist` as the output directory. `vercel.json` already rewrites all routes to `index.html`.

## Credits

Created by **minhtrong67** with AI assistance from **Claude Sonnet 5.5** (Anthropic).

## License

Released under the [MIT License](LICENSE).
