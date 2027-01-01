# DevTrack

DevTrack is a single-page personal productivity and learning tracker built with React, Vite, and Firebase. It combines time tracking, Pomodoro timers, analytics, and a 365-day study consistency system with real-time cloud sync via Firebase Realtime Database and Google authentication.

## Features

### Core Tracking
- **Dashboard**: Daily, weekly, and streak summaries, time-tracking charts, category and project breakdowns, today's 4-track plan strip, certification roadmap summary, consistency progress panel, and a filterable Task Clipboard for missed and upcoming tasks.
- **Timer**: Live stopwatch/timer, Pomodoro focus cycles (25/5/15 minutes), floating picture-in-picture controls, audio alarm alerts, and manual entry logging.
- **Reports**: Historical charts and breakdowns of logged time by category, project, and period.
- **Settings**: Configure daily/weekly goals, custom categories, projects, activity goals, and data management/restore options.

### Project Consistency System
Accessible from the **Consistency** menu in the navigation bar:
- **Daily Plan**: Command center for the current day's 4-track syllabus (Learn, Practice, DSA, Project), year progress, DSA practice links, checkpoints, and quick logs for DSA problems and GitHub commits.
- **All Days**: Full 365-day plan overview grouped by volume with search, status filters (`All`, `Done`, `Missed`, `Upcoming`), per-track checkboxes, and day-level completion/undo.
- **Resources (Syllabus)** & **Resources**: Curated syllabus resources and general learning references.
- **Link Vault**: Save, organize, and remove custom resource links.
- **Daily Mission**: Curriculum-generated topic mission view with spaced-repetition revision queue, bonus suggestions, and readiness scoring.
- **Daily Planner, Goals, Roadmap, Projects, Certifications, Study Sessions, Notes, Habits, Statistics, Placement, and Weekly Review**: Dedicated views for long-term planning and career tracking.

## Tech Stack

- **UI**: React 18
- **Build Tool**: Vite 5
- **Backend / Database**: Firebase Realtime Database (Firebase SDK 10)
- **Authentication**: Firebase Auth (Google OAuth)
- **Charts & Icons**: Recharts, Lucide React
- **Deployment**: Vercel (SPA rewrite configured in `vercel.json`)

## Project Structure

```text
DEVTRACK/
├── index.html          # HTML entry point
├── package.json        # Dependencies and npm scripts
├── vite.config.js      # Vite configuration (host: true, port: 5173)
├── vercel.json         # Vercel SPA routing rewrites
└── src/
    ├── index.jsx       # React root mount
    ├── App.jsx         # Auth gate, shared state hub, and view routing
    ├── firebase.js     # Firebase initialization (auth, db, Google provider)
    ├── components/     # Reusable UI components (Header, Card, timers, panels)
    ├── views/          # Full-page views for core and consistency modules
    ├── hooks/          # Custom hooks (Firebase sync, auth, mission engine, timers)
    ├── engine/         # Mission generation, spaced repetition, and readiness logic
    ├── data/           # Constants, 365-day curriculum, DSA guide, and resources
    ├── utils/          # Date/time helpers, chart builders, and sound utility
    └── styles/         # Global CSS styles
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

   The app runs on `http://localhost:5173` by default. Because `vite.config.js` sets `host: true`, it is also reachable from other devices on your local network.

## Available Commands

| Command | Description |
| --- | --- |
| `npm install` | Install project dependencies. |
| `npm run dev` | Start the Vite development server on port `5173`. |
| `npm run build` | Build the production bundle into `dist/`. |
| `npm run preview` | Serve the production build locally for verification. |

## Firebase Configuration

Firebase is initialized in `src/firebase.js` using the client-side web configuration for authentication (`GoogleAuthProvider`) and Realtime Database. All user data is synced under `users/{uid}` in real time.

If you want to connect your own Firebase project:
1. Enable **Google** sign-in under Firebase Authentication.
2. Create a **Realtime Database** instance with appropriate per-user security rules.
3. Replace the `firebaseConfig` object in `src/firebase.js` with your project's configuration.

## Deployment

This project is configured for Vercel via `vercel.json`, which rewrites all routes to `/index.html`.

- Build command: `npm run build`
- Output directory: `dist`
- Manual deploy with Vercel CLI:

  ```bash
  vercel --prod
  ```
