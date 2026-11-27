<div align="center">

# 🌐 My Web Apps

**A collection of small, installable web apps built to solve everyday needs.**

[![React](https://img.shields.io/badge/React-18%20%7C%2019-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-Build-646CFF?logo=vite&logoColor=white)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore-FFCA28?logo=firebase&logoColor=black)](https://firebase.google.com)
[![PWA](https://img.shields.io/badge/PWA-Installable-5A0FC8?logo=pwa&logoColor=white)](#-tech-stack)
[![Material 3 Expressive](https://img.shields.io/badge/UI-Material%203%20Expressive-6750A4?logo=materialdesign&logoColor=white)](https://m3.material.io/)

[Live site](https://minhtrong67.github.io/my-web-apps/) •
[Apps](#-apps) •
[Tech stack](#-tech-stack) •
[Quick start](#-quick-start) •
[Firebase setup](#-firebase-setup) •
[Deployment](#-build--deployment)

</div>

---

## 🌟 Overview

`my-web-apps` is a monorepo of independent web apps by **minhtrong67**. Every subfolder is a standalone project with its own `package.json`, build configuration and README, so each app can be developed and deployed without touching the others.

The apps focus on practical use:

- 📱 Responsive layout for phone and desktop
- 🌐 Vietnamese and English interface
- 📲 Installable as a native-like app through PWA
- 🎨 Material 3 Expressive design, tuned for each product

---

## 📱 Apps

### Productivity & Personal Tools

| App | Description | Stack |
| --- | ----------- | ----- |
| 📅 [**Calendar Pro**](./calendar-pro) | Vietnamese solar/lunar calendar with Can Chi, auspicious hours, holidays and countdowns. | React 18 · Vite · Tailwind · Vitest |
| 💸 [**Expenser**](./expenser) | Personal income and expense tracker with multiple wallets, categories, charts, reminders and sync. | React 19 · Vite · Firebase · Recharts · PWA |
| 🙂 [**Moody**](./moody) | Mood journal with 5-level check-ins, activities, calendar, trends and reports. | React 18 · Vite · Firebase · Recharts · PWA |
| 🔥 [**Streak Logger**](./streak-logger) | Track time since a personal milestone, with streak log, statistics and report export. | React 19 · Vite · Firebase · Recharts · PWA |

### Vaults & Storage

| App | Description | Stack |
| --- | ----------- | ----- |
| 🗂️ [**Personal Keep**](./personal-keep) | Store and manage projects, accounts, websites, prompts and API keys. | React 18 · Vite · Firebase · PWA |
| 🔐 [**Sayuri Vault**](./sayuri-vault) | Modular personal data vault with search, categories, import/export and in-browser password encryption. | React 19 · Vite · Firebase · Tailwind |
| 📶 [**Wifi Vault**](./wifi-vault) | Save, search, categorize and back up Wi-Fi passwords. | React 18 · Vite · Firebase · Recharts · PWA |

### Game Databases (fan projects)

| App | Description | Stack |
| --- | ----------- | ----- |
| 🎮 [**BA List**](./ba-list) | Blue Archive student lookup with smart search, filters, detail pages and offline mode. | React 19 · Vite · Tailwind · PWA |
| ⚓ [**Azur Lane Shipgirls**](./azur-lane-shipgirls) | Azur Lane shipgirl browser. | React · Vite |
| 🏇 [**Umamusume Roster**](./umamusume-roster) | Umamusume character roster. | React · Vite |
| 💿 [**ZZZ Agents**](./zzz-agents) | Zenless Zone Zero agent browser. | React · Vite |

### Templates

| App | Description |
| --- | ----------- |
| 🧱 [**Blank Project**](./blank-project) | Starter template for creating a new app in this repository. |

> 📝 Descriptions of the four game databases and the starter template are based on folder names. Please verify them.
>
> The game apps are unofficial fan projects. All game names, characters and assets belong to their respective owners.

Each app has its own README with details on features, screenshots, data structure and deployment.

---

## 🧰 Tech Stack

| Area | Technology |
| ---- | ---------- |
| Frontend | React, React DOM |
| Build tool | Vite |
| Styling | Tailwind CSS, CSS variables for Material 3 Expressive |
| Backend & auth | Firebase Authentication, Cloud Firestore (apps that sync data) |
| PWA | `vite-plugin-pwa`, service worker, web manifest |
| Charts & export | Recharts, jsPDF, SheetJS |
| Icons | Lucide Icons and product-specific icon sets |

Dependency versions differ between apps. Always run commands inside the app's own folder, not the repository root.

---

## 🚀 Quick Start

### Requirements

- Node.js 18 or newer
- npm 9 or newer
- A Firebase project, if the app contains a `.env.example` file

### Run an app

Example with `wifi-vault`:

```bash
git clone https://github.com/minhtrong67/my-web-apps.git
cd my-web-apps/wifi-vault
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. Replace `wifi-vault` with any app folder.

### Common scripts

Run inside an app folder:

```bash
npm run dev       # development server
npm run build     # production build to dist/
npm run preview   # preview the production build
```

Some apps add scripts such as `lint`, `test`, `icons`, `theme` or i18n checks. Run `npm run` to list them.

---

## 🔥 Firebase Setup

Apps that include a `.env.example` file need configuration before sign-in or synced data will work:

```bash
cp .env.example .env
```

Then fill in the Firebase Web App values:

1. Create or select a project in the [Firebase Console](https://console.firebase.google.com).
2. Add a **Web App** and copy its configuration into `.env`.
3. Enable **Google** in *Authentication → Sign-in method* if the app uses Google sign-in.
4. Create a **Cloud Firestore** database.
5. Apply the `firestore.rules` file shipped with the app, if present.
6. When deploying, add your production domain to *Authorized domains* in Firebase Authentication.

> ⚠️ Never commit `.env` files or secrets. Firebase client config is visible in the frontend, so data access must be protected by Firestore Rules. Do not reuse an app's sample rules in another project unless you understand its data model.

---

## 📦 Build & Deployment

Each app builds independently:

```bash
cd <app-folder>
npm install
npm run build
```

The output in `dist/` can be hosted on Firebase Hosting, Vercel, Netlify or any static host that supports SPAs. For apps using React Router, configure the server to rewrite unknown routes to `index.html`.

For Firebase-backed apps:

- Set production environment variables on your hosting platform.
- Add the deployed domain to Firebase *Authorized domains*.
- Review Firestore Rules before opening public access.

---

## 📁 Repository Structure

```text
my-web-apps/
├── azur-lane-shipgirls/   # Azur Lane shipgirl browser
├── ba-list/               # Blue Archive student lookup
├── blank-project/         # Starter template
├── calendar-pro/          # Vietnamese lunar calendar
├── expenser/              # Expense tracker
├── moody/                 # Mood journal
├── personal-keep/         # Projects, accounts, websites and prompts
├── sayuri-vault/          # Modular personal data vault
├── streak-logger/         # Streak and milestone tracker
├── umamusume-roster/      # Umamusume character roster
├── wifi-vault/            # Wi-Fi password manager
├── zzz-agents/            # Zenless Zone Zero agents
├── index.html             # Collection landing page
└── README.md              # Documentation
```

Do not share `node_modules` or `.env` files between apps.

---

## 🤝 Contributing

1. Fork the repository.
2. Create a branch: `git checkout -b feat/my-change`
3. Limit changes to the folder of the app you are modifying.
4. Update that app's README when features, environment variables or commands change.
5. Run `npm run build` (and `lint` / `test` if available), and check mobile and desktop layouts.
6. Open a pull request describing the goal, scope and how you tested it.

Please do not commit personal data, real API keys, credentials or exported files.

---

## 📄 License

Licenses may differ between apps. Check the `LICENSE` file or the **License** section in each app's README before using or redistributing the code.

## 👤 Author

Designed and developed by [**minhtrong67**](https://github.com/minhtrong67), with the help of AI tools during research and development.

---

<div align="center">

⭐ If you find these apps useful, please give the repository a star!

</div>
