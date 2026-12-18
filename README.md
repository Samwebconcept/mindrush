# MINDRUSH

**Think Fast. Solve Smart. Beat Everyone.**

MINDRUSH is a competitive brain puzzle platform for web and Android. This
repository is the development baseline; gameplay, authentication, and
competitive services will be implemented in deliberate, testable phases.

## Requirements

- Node.js 22 or later
- npm 10 or later

## Getting started

```bash
npm install
cp .env.example apps/web/.env.local
npm run dev
```

The web app is available at [http://localhost:3000](http://localhost:3000).
Supabase-backed features remain unavailable until the local environment values
are configured.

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

No Supabase project or production credentials are required to run the initial
web shell. Never commit `.env` files or private service credentials.
