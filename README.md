# MINDRUSH

**Think Fast. Solve Smart. Beat Everyone.**

MINDRUSH is a brain puzzle platform for web and Android. The web app currently
provides a playable, browser-only solo game; authentication and live competitive
services are not connected yet.

## Requirements

- Node.js 22 or later
- npm 10 or later

## Getting started

```bash
npm install
npm run dev
```

The web app is available at [http://localhost:3000](http://localhost:3000).

## Current playable scope

- Logic Rush, Memory Flash, and Math Attack, with five rounds per run.
- A UTC Daily Five set that changes each day.
- Timed answers, immediate feedback, and a speed-weighted practice score.
- Difficulty selection, pause/resume, exit confirmation, and optional sound.
- Local XP, best scores, daily streaks, and achievements stored in this browser.

Local progress can be cleared with browser site data and is not synced to an
account. Puzzle answers and scores are client-side, so scores are not valid for
ranked competition.

## Backend status

The Supabase migration in `supabase/migrations` defines the initial profile,
puzzle, daily challenge, match, and leaderboard schema with row-level security
and trusted result RPCs. It has not been applied to a Supabase project or
validated against a live database. The multiplayer server is currently only a
health endpoint; guest sign-in, profile synchronization, ranked matchmaking,
friends, and public leaderboards are not yet available.

Practice mode does not require Supabase. Applying the migration alone does not
enable those services; they also need server-side implementation and project
configuration.

## Workspace map

| Path                   | Responsibility                       |
| ---------------------- | ------------------------------------ |
| `apps/web`             | Next.js web application              |
| `apps/server`          | Node.js multiplayer service          |
| `apps/mobile`          | Capacitor Android wrapper            |
| `packages/shared`      | Shared types and validated contracts |
| `packages/game-engine` | Phaser game engine                   |
| `packages/ui`          | Shared React UI components           |
| `supabase/migrations`  | Versioned database migrations        |
| `tests/e2e`            | Playwright end-to-end tests          |

## Common commands

```bash
npm run dev           # Start the web app
npm run dev:server    # Start the multiplayer service
npm run lint          # Lint workspaces
npm run typecheck     # Type-check workspaces
npm test              # Run unit tests
npm run test:e2e      # Run browser tests
npm run build         # Build the web app
```

No database project or credentials are required to play the solo game. Never
commit `.env` files or private service credentials.
