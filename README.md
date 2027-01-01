# DevTrack

DevTrack is a single-page personal productivity and learning tracker built with React, Vite, and Firebase. It combines time tracking, Pomodoro focus cycles, analytics, and a 365-day study consistency system with real-time cloud sync via Firebase Realtime Database and Google authentication.

## Features

### Overview & Plan
- **Dashboard**: Lean daily command center with day/year progress, quick links to active focus items, 4 KPI cards (`Today`, `This Week`, `Streak`, `Days Done`), today's 4-track plan strip, a filterable Task Clipboard for missed and upcoming tasks, weekly bar and category charts, last 7 days strip, readiness bars, active activity goals, and recent sessions.
- **Timer**: Live stopwatch and Pomodoro timer (25/5/15 minutes) with floating picture-in-picture windows, audio alarm alerts, category/project tagging, automatic logging when a Pomodoro focus cycle finishes, and a Manual Entry modal.
- **Daily Plan**: Focused view for the current day's 4-track syllabus (`Learn`, `Practice`, `DSA`, `Project`), checkpoints, DSA practice links, mini-projects, and quick logs for DSA problems and GitHub commits.
- **Daily Mission**: Curriculum-generated mission view with topic completion toggles, spaced-repetition revision queue, bonus suggestions, and readiness tracking.
- **All Days**: Single-card horizontal Study Planner across all 365 days with smooth wheel/trackpad scrolling, direct date picker jump, `Today` button, status filters, expandable day details, and a `By Volume` collapsible list view.

### Career
- **Roadmap**: Three tabs (`365-Day Plan`, `Learning Roadmap`, `Career Campaign`) with expandable volume-by-week progress bars and dynamic progress tracking.
- **Projects**: Two-pane workspace with search, status/difficulty filters, tech stack, GitHub link, timeline dates, project notes, and interactive mini goals that auto-calculate progress.
- **Certifications**: Track planned and custom certifications and completion status.
- **Placement**: Manage interview prep, resume, portfolio, and application tasks.

### Learning Library
- **Resources (Syllabus)**: Curated resources mapped to the 365-day curriculum.
- **Resources & Links**: Combined view with segmented tabs for tracking learning resources and managing saved link cards (Link Vault).
- **Notes**: Two-pane Study Notes editor with search, subject filtering, pinning, tags, live word count, and saved timestamps.

### Analytics & Settings
- **Reports**: Historical breakdowns including weekly, 4-week, 30-day, and category analytics with CSV export.
- **Statistics**: Long-term consistency and curriculum progress statistics.
- **Settings**: Daily/weekly time goals, activity goals, custom categories, projects, and data backup/restore options.

## Navigation Layout

- **Retractable Sidebar**: Grouped by daily workflow (`Overview & Plan`, `Career`, `Learning Library`, `Analytics`) with a collapsible desktop mode (persisted in `localStorage`), a pinned Daily Goal progress card, and Settings at the bottom. Converts to a slide-over drawer on mobile screens.
- **Top Bar**: Displays the active view title, live date/clock, streak badge, today's total duration, quick Timer button, and user sign-out menu.

## Tech Stack

- **UI**: React 18
- **Build Tool**: Vite 5 (ESM)
- **Backend / Database**: Firebase Realtime Database (Firebase SDK 10)
- **Authentication**: Firebase Auth (Google OAuth)
- **Charts & Icons**: Recharts, Lucide React
- **Deployment**: Vercel (SPA rewrite configured in `vercel.json`)

## Project Structure

```text
DEVTRACK/
├── index.html          # HTML entry point
├── package.json        # Dependencies and npm scripts ("type": "module")
├── vite.config.js      # Vite config and Rollup manual chunk splitting
├── vercel.json         # Vercel SPA routing rewrites
└── src/
    ├── index.jsx       # React root mount
    ├── App.jsx         # Auth gate, shared state hub, and view routing
    ├── firebase.js     # Firebase initialization (auth, db, Google provider)
    ├── components/     # Sidebar, Header, Card, LinkCard, modals, floating timers
    ├── views/          # Full-page views for core and consistency modules
    ├── hooks/          # Auth, Firebase sync, mission engine, timer, Pomodoro, PiP
    ├── engine/         # Mission generation, spaced repetition, and readiness logic
    ├── data/           # Constants, 365-day curriculum, DSA guide, and resources
    ├── utils/          # Date/time helpers, chart builders, and sound utility
    └── styles/         # Global CSS theme tokens and responsive layout rules
```

## Prerequisites

- **Node.js** (v18 or later recommended)
- **npm** (included with Node.js)
- A Google account to sign in via Firebase Authentication

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the development server**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173`. Because `vite.config.js` sets `host: true`, the dev server is also reachable from other devices on your local network.

## Available Commands

| Command | Description |
| --- | --- |
| `npm install` | Install project dependencies. |
| `npm run dev` | Start the Vite development server on port `5173` with hot reload. |
| `npm run build` | Build the optimized production bundle into `dist/`. |
| `npm run preview` | Serve the built `dist/` bundle locally on port `4173` to verify production output. |
| `npm run lint` | Run ESLint checks across `src/` (`no-undef`, React & Hooks rules). |
| `npm test` | Run unit tests (`helpers.js`, `missionEngine.js`) with Vitest. |

## Firebase Configuration

Firebase is initialized in `src/firebase.js` using the client-side web configuration for Google sign-in and Realtime Database. All user data is synced under `users/{uid}` in real time using per-item keyed writes with error notifications.

Deploy or paste the rules in `database.rules.json` into Firebase Console → Realtime Database → Rules so every user can only read/write their own `users/{uid}` path.

To connect your own Firebase project:
1. Enable **Google** sign-in under Firebase Authentication.
2. Create a **Realtime Database** instance with per-user security rules.
3. Replace the `firebaseConfig` object in `src/firebase.js` with your project's configuration.

## Deployment

This project is configured for Vercel via `vercel.json`, which rewrites all routes to `/index.html`.

- Build command: `npm run build`
- Output directory: `dist`
- Manual deploy via Vercel CLI:

  ```bash
  vercel --prod
  ```
