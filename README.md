# MINDRUSH

**Think Fast. Solve Smart. Beat Everyone.**

MINDRUSH is a competitive brain puzzle platform for web and Android. This
repository currently contains a playable browser-only practice prototype;
authentication and competitive services remain future work.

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
- Timed answers, immediate feedback, and a speed-weighted practice score.
- No account, database, network service, saved history, or ranked results.

Practice answers and scores run in the browser and are not authoritative for
competitive play.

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

No database project or credentials are required to play the prototype. Never
commit `.env` files or private service credentials.
