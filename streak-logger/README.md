<div align="center">

<img src="public/favicon.svg" alt="Streak Logger logo" width="96" height="96" />

# Streak Logger

**Keep the streak alive.** Track the time since a milestone, keep a daily streak journal and see your progress in clear charts.

</div>

---

## Overview

Streak Logger is a privacy-first progressive web app for people who build habits. Sign in with Google, set a milestone (for example "no sugar since…") and the app counts the elapsed time live. Alongside it you keep a streak journal, and the statistics page turns those entries into charts. Data syncs in real time across devices through Firebase, and every account can only read and write its own data.

## Features

| Area | What you get |
| --- | --- |
| **Time Streak** | Live counter (years, months, days, hours, minutes, seconds) since your milestone, labeled edit, reset and copy buttons and a countdown for future milestones. *Reset to now* asks for confirmation, then moves the milestone to the current date and time. |
| **Streak Journal** | Add, edit and delete entries. Always-visible search, plus filters for time of day and date range. Sortable table on desktop, swipeable cards on mobile (swipe right to edit, left to delete). Editing saves right away; deleting always asks for confirmation. |
| **Statistics** | Highlights and two pie charts (by month and by time of day) for the selected year, with a wavy progress bar per slice. Export the summary as a PNG image. |
| **Settings** | Light, dark or system mode; theme color (19 presets or **Auto**); text size; language (English, Tiếng Việt or System); full data export and import; install prompt. |
| **Backup** | Export everything (milestone and journal) as a single JSON or CSV file, and import either format back. |
| **Offline friendly** | Installable PWA with an offline banner that appears only while the connection is down. |

## Design

The interface follows Material 3 Expressive and adapts to the window size.

- **Adaptive navigation**: bottom navigation bar below 768 px, navigation rail from 768 px, full navigation drawer (collapsible) from 1024 px.
- **Adaptive forms**: full-screen sheet on mobile, centered dialog on larger screens.
- **Color**: roles (`primary`, `surface-container-*`, `outline-variant`, …) are generated at runtime from the chosen theme color with the Material dynamic color algorithm (Vibrant variant), in light and dark. *Auto* reads the device accent color through the CSS `AccentColor` keyword, so it works where the browser exposes one (Windows, macOS, Linux, ChromeOS). Browsers do not expose Android's Material You wallpaper colors; there *Auto* falls back to the brand color.
- **Shape and motion**: large radii, buttons that morph on press, spring easing for small elements, emphasized easing for page and sheet transitions, ripple and state layers. `prefers-reduced-motion` is respected.
- **Feedback**: snackbars are reserved for errors and results that are not visible on screen (for example an import summary). Actions that already update the screen (save, copy, theme change) do not show one.
- **Typography**: the device's default system font. Text size is adjustable.

## Tech stack

- **UI**: React 19, Vite, Tailwind CSS v4, Lucide icons
- **Color**: `@material/material-color-utilities`
- **Backend**: Firebase Authentication (Google) and Cloud Firestore
- **Charts and image export**: Recharts and the Canvas API
- **Data files**: PapaParse
- **PWA**: `vite-plugin-pwa` (Workbox)
- **Tooling**: pnpm, oxlint, sharp (icon generation)

## Getting started

Requirements: Node.js 20.19 or newer and pnpm 10 or newer.

### 1. Create a Firebase project

1. Create a project in the Firebase console.
2. **Authentication → Sign-in method**: enable **Google**.
3. **Firestore Database**: create a database in production mode.
4. **Project settings → Your apps**: add a Web app and copy its configuration.

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Until these are set, the sign-in screen shows a configuration warning.

### 3. Publish the Firestore rules

Paste `firestore.rules` into **Firestore Database → Rules** and publish, or use the Firebase CLI:

```bash
pnpm dlx firebase-tools login
pnpm dlx firebase-tools use --add
pnpm dlx firebase-tools deploy --only firestore:rules
```

### 4. Run the app

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`. For a production build:

```bash
pnpm build
pnpm preview
```

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build in `dist/` |
| `pnpm preview` | Serve the production build locally |
| `pnpm lint` | Run oxlint |
| `pnpm icons` | Regenerate favicons, PWA icons and iOS splash screens from `src/theme/brand.js` |

## Deployment

The build output in `dist/` is a static site and can be hosted anywhere. Configure the same `VITE_FIREBASE_*` variables on your host. Single-page routing needs a fallback to `index.html`; `vercel.json` already contains it for Vercel. Add your production domain under **Authentication → Settings → Authorized domains** in the Firebase console.

## Data model

Data lives under `users/{uid}` and is readable and writable only by that user (see `firestore.rules`, which also validates field types and lengths).

| Path | Fields |
| --- | --- |
| `users/{uid}/timeStreaks/current` | `title`, `start_at` (ISO date-time), `note` |
| `users/{uid}/streakPosts/{id}` | `post_date` (`YYYY-MM-DD`), `post_time` (`HH:mm`), `duration`, `description` |

## Backup format

**Export** (Settings → Your data) creates one file containing the milestone and every journal entry.

JSON:

```json
{
  "app": "streak-logger",
  "version": 2,
  "exportedAt": "2026-12-04T09:30:00.000Z",
  "timeStreak": { "title": "No sugar", "start_at": "2026-11-22T00:25:00.000Z", "note": null },
  "streakPosts": [
    { "post_date": "2026-12-04", "post_time": "06:30", "duration": "45 minutes", "description": null }
  ]
}
```

CSV (header row, then one `milestone` row and one `entry` row per journal entry):

```csv
type,date,time,duration,description,title,start_at,note
milestone,,,,,No sugar,2026-11-22T00:25:00.000Z,
entry,2026-12-04,06:30,45 minutes,,,,
```

**Import** accepts these two formats. Entries that match an existing one (same date, time and duration) are overwritten instead of duplicated. A file that contains a milestone replaces the current milestone. Older files that only contain journal entries (a JSON array, or a CSV with `Date`, `Time`, `Duration` and `Description` columns) are also accepted. The maximum file size is 5 MB.

## Project structure

```text
src/
├─ components/     Layout, navigation, forms and shared UI (components/ui)
├─ context/        Auth, theme, language, appearance and toast providers
├─ hooks/          Firestore subscriptions, media queries, PWA install
├─ i18n/           English and Vietnamese strings
├─ lib/            Firebase initialization
├─ pages/          Login, Time Streak, Streak Journal, Statistics, Settings
├─ theme/          Brand logo geometry and Material color generation
└─ utils/          Backup, dates, validation, statistics and the PNG report
public/            Manifests, favicons, PWA icons and iOS splash screens
scripts/           Icon generator
```

## Progressive Web App

Streak Logger can be installed on desktop and mobile. The manifest comes in a light and a dark variant so the system splash screen matches the interface. Icons are generated by `pnpm icons` from a single logo definition:

- `favicon.svg`, `favicon.ico` (16, 32, 48) and PNG favicons use a bolder flame so the logo stays readable at small sizes.
- `icon-192.png` and `icon-512.png` are the standard icons.
- `icon-maskable-192.png` and `icon-maskable-512.png` keep the logo inside the safe zone for adaptive icon masks.
- `icon-monochrome-512.png` is used for themed icons on Android 13 and newer.
- `apple-touch-icon.png` is an opaque 180 × 180 square, as iOS requires.

## Credits

Built by [minhtrong67](https://github.com/minhtrong67) with the support of Claude Sonnet 5.5.
