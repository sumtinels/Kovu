# Kovu

A gamified habit and task tracker — a Next.js PWA with a mascot companion, streaks, and Firebase-backed sync, built for daily use on a phone.

## Stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Firebase** (Auth, Firestore, Admin SDK) — `firebase.json`, `.firebaserc` project: `kovu-49f94`
- **Tailwind CSS 4**
- **Serwist** for PWA/service-worker support (offline, installable)
- **Recharts** + `react-calendar-heatmap` for progress visualization
- **Jest** + Testing Library for tests

## Project structure

```
src/app/            routes: dashboard, tasks, habits, kovu (mascot), profile, settings, login, api/
src/components/      mascot, pixel-art UI components
src/lib/             auth, firebase, firestore, gamification, mascot logic, notifications, design tokens, seed data
functions/           Firebase Cloud Functions
scripts/             sprite generation and other build scripts
docs/superpowers/    project skill/workflow docs
```

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Environment variables live in `.env.local` (see `.env.local.example` for the required keys — Firebase client + admin config).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm test` | Jest test suite |
| `npm run generate-sprites` | Regenerate mascot sprite assets |

## Deploying

Firebase Hosting + Functions, via the Firebase CLI:

```bash
firebase deploy
```

Firestore rules are split by environment: `firestore.dev.rules` / `firestore.prod.rules`, symlinked/copied into `firestore.rules` for the active target.

> Deploys are how changes actually get tested — this is used live on a phone, so local-only changes aren't visible until pushed and deployed.

## Notes for contributors (incl. AI agents)

This project pins a pre-release Next.js version with breaking changes from the version most tooling/training data assumes. See `AGENTS.md` — read the relevant guide under `node_modules/next/dist/docs/` before writing Next.js code here, and heed deprecation notices.
