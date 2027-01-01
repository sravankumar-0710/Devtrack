# DevTrack

DevTrack is a single-page personal productivity and learning tracker built with React, Vite, and Firebase. It combines time tracking, Pomodoro focus cycles, analytics, and a 365-day study consistency system with real-time cloud sync via Firebase Realtime Database, Email/Password and Google authentication, and an isolated local-device mode.

![DevTrack Dashboard](assets/screenshot-dashboard.jpg)

## Features

### Overview & Plan
- **Dashboard**: Unified obsidian `MagicBento` command center with animated `CountUp` KPIs (`Today`, `This Week`, `Streak`, `Days Done`), day/year progress, active focus links, today's 4-track plan strip, a filterable `Task Clipboard` (`Catch up` / `Upcoming`) rendered with `AnimatedList`, weekly bar chart, ranked `BY CATEGORY` horizontal breakdown, last 7 days strip, readiness bars, active activity goals, and recent sessions.
- **Today**: Consolidated daily workspace combining today's 4-track syllabus (`Learn`, `Practice`, `DSA`, `Project`), checkpoints, DSA practice links, mini-projects, spaced-repetition revision queue, bonus suggestions, and quick logs for DSA problems and GitHub commits.
- **Timer**: Live stopwatch and Pomodoro timer (25/5/15 minutes) with floating picture-in-picture windows, audio alarm alerts, category/project tagging, automatic logging when a Pomodoro focus cycle finishes, and a Manual Entry modal.
- **All Days**: Windowed horizontal Study Planner across all 365 days (`REACT.memo` day columns with lean overscan and cached date formatting), smooth wheel/trackpad scrolling, direct date picker and Day-number (`1–365`) jump, `Today` button, status filters (`All`, `Done`, `Catch up`, `Upcoming`), a `By Volume` collapsible list view, keyboard `ArrowLeft`/`ArrowRight` navigation, and a right-side slide-over **Day Detail Drawer** showing full untruncated tracks.

### Career
- **Roadmap**: Three tabs (`365-Day Plan`, `Learning Roadmap`, `Career Campaign`) with expandable volume-by-week progress bars and dynamic completion tracking.
- **Projects**: Two-pane workspace with search, status/difficulty filters, tech stack, GitHub link, timeline dates, project notes, and interactive mini goals that auto-calculate progress.
- **Certifications**: Track planned and custom certifications and completion status.
- **Placement**: Manage interview prep, resume, portfolio, and application tasks.

### Learning Library
- **Library**: Unified tabbed view combining **Saved & Links** (personal resource tracker and Link Vault) and **Syllabus** (curated reference platforms mapped to the 365-day curriculum). Legacy hash routes (`#resources`, `#syllabus-resources`) continue to open the matching tab.
- **Notes**: Two-pane Study Notes editor with search, subject filtering, pinning, tags, live word count, and saved timestamps.

### Analytics & Settings
- **Insights**: Unified tabbed view combining **Reports** (weekly, 4-week, 30-day, and category breakdowns with CSV export) and **Statistics** (long-term streaks, curriculum volume progress, and milestones). Legacy hash routes (`#reports`, `#statistics`) continue to open the matching tab.
- **Settings**:
  - **Navigation Layout**: Switch between **Bottom Dock** and **Aside Sidebar**, pin or auto-hide either navigation bar, and toggle **Dark / Negative Light Mode**.
  - **365-Day Plan Schedule**: View your current day, edit your plan start date, or shift Day 1 to today while keeping completed tasks intact.
  - **Data & Backup**: JSON backup/restore, CSV export, storage stats, and clear-data confirmation.
  - **Productivity Goals**: Daily and weekly duration targets.
  - **Activity Goals & Reminders**: Recurring category targets with browser notification reminders.

## Design System & Navigation

- **Monochrome + Studio Red Palette**: Pure black-to-white (`#000000` to `#FFFFFF`) surfaces with a multi-variant studio red CSS token ramp (`--red-deep`, `--red-oxblood`, `--red-crimson`, `--red-core`, `--red-bright`, `--red-soft`, `--red-rose`) applied symmetrically across chrome, KPI accents, active nav indicators, and catch-up alerts. Legacy rainbow colors on stored categories/projects are automatically rendered in clean monochrome shades.
- **Negative Light Mode**: One-click Sun/Moon toggle in the top bar (and Settings) with a compact inline confirmation popover. Inverts black/white surfaces with `invert(1) hue-rotate(180deg)` so studio red accents and user profile photos retain natural color, paired with high-contrast button/input/card backgrounds and darker, thicker click waves.
- **Dual Switchable Navigation** (persisted in `localStorage`):
  - **Aside Sidebar** with React Bits `<BranchedMenu />` animated SVG branch lines, collapsible workflow sections, `All Days` catch-up badge, pinned Daily Goal card, compact 72px icon rail when pinned and collapsed, and smooth left-edge auto-hide when unpinned.
  - **Bottom Dock** with pointer magnification (direct DOM `requestAnimationFrame` transforms), `More` popover for secondary views and Daily Goal progress, smooth bottom-edge auto-hide, one-time discovery cue, and a **Pin Dock** toggle.
- **Interactive Polish**: Unified `MagicBento` border glow and spotlight, `AnimatedList`, `CountUp`, scroll-triggered spring reveals, and a DPR-1 `Path2D` Voronoi-clipped multi-wave click-border canvas (`clickWaves.js`).
- **Hash Routing**: Every view uses clean hash URLs (`#dashboard`, `#today`, `#timer`, `#all-days`, `#roadmap`, `#projects`, `#certifications`, `#placement`, `#library`, `#notes`, `#insights`, `#settings`) so refresh and browser Back/Forward work reliably.

## Tech Stack

- **UI**: React 18
- **Build Tool**: Vite 5 (ESM)
- **Backend / Database**: Firebase Realtime Database (Firebase SDK 10)
- **Authentication**: Firebase Auth (Email/Password + Google OAuth) + isolated Local Device mode
- **Charts & Icons**: Recharts, Lucide React, `@hugeicons/react`, `@hugeicons/core-free-icons`
- **Checks & Tests**: ESLint 9, Vitest
- **Deployment**: Vercel (SPA rewrite configured in `vercel.json`)

## Project Structure

```text
DEVTRACK/
├── assets/
│   └── screenshot-dashboard.jpg  # Dashboard preview used in README
├── index.html                    # HTML entry point
├── package.json                  # Dependencies and npm scripts ("type": "module")
├── vite.config.js                # Vite config and Rollup manual chunk splitting
├── eslint.config.js              # ESLint 9 flat config
├── database.rules.json           # Firebase Realtime Database per-user security rules
├── vercel.json                   # Vercel SPA routing rewrites
└── src/
    ├── index.jsx                 # React root mount, initial theme & global UI effects
    ├── App.jsx                   # Auth gate, hash router, state hub, nav/theme switcher
    ├── firebase.js               # Firebase initialization (auth, db, Google provider)
    ├── __tests__/                # Vitest unit tests
    ├── components/               # BranchedMenu, Dock, Sidebar, Header, MagicBento, AnimatedList, CountUp, modals
    ├── views/                    # Dashboard, Today, Timer, AllDays, Insights, Library, Projects, Notes, Settings, etc.
    ├── hooks/                    # Auth, Firebase sync, mission engine, timer, Pomodoro, PiP
    ├── engine/                   # Mission generation, spaced repetition, and readiness logic
    ├── data/                     # Constants, 365-day curriculum, DSA guide, and resources
    ├── utils/                    # Date/time helpers, chart builders, clickWaves, magicCardGlow, scrollReveal, sound
    └── styles/                   # global.css and breathing.css theme tokens & responsive rules
```

## Prerequisites

- **Node.js** (v18 or later recommended)
- **npm** (included with Node.js)
- Optional: A Firebase project for cloud sync (otherwise **Continue locally** works without an account)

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

Firebase is initialized in `src/firebase.js` using the client-side web configuration for authentication and Realtime Database. All user data is isolated under `users/{uid}` using per-item keyed writes with error toast notifications, and each new user signup starts at Day 1 with their own `profile.planStartDate`.

Deploy or paste the rules in `database.rules.json` into Firebase Console -> Realtime Database -> Rules so every user can only read/write their own `users/{uid}` path.

To connect your own Firebase project:
1. Enable **Email/Password** and **Google** sign-in under Firebase Authentication -> Sign-in method.
2. Create a **Realtime Database** instance and publish `database.rules.json`.
3. Replace the `firebaseConfig` object in `src/firebase.js` with your project's configuration.

## Deployment

This project is configured for Vercel via `vercel.json`, which rewrites all routes to `/index.html`.

- Build command: `npm run build`
- Output directory: `dist`
- Manual deploy via Vercel CLI:

  ```bash
  vercel --prod
  ```
