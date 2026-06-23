# Rock Snail Garden

A relaxing browser pet management game where players care for snails with geological rock-type shells, grow mineral crystals on their backs, harvest gems, discover new snails via gacha, and breed them.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5, mounted at `/api`
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)
- Frontend: React + Vite, Tailwind CSS, Framer Motion, Wouter routing

## Where things live

- `lib/db/src/schema/` — Drizzle schema (`playersTable`, `snailsTable`)
- `lib/api-spec/openapi.yaml` — OpenAPI contract (source of truth for API)
- `lib/api-client-react/src/generated/api.ts` — generated hooks (do not edit)
- `artifacts/api-server/src/lib/gameData.ts` — all game constants (rock types, minerals, foods, probabilities)
- `artifacts/api-server/src/routes/` — route handlers (player, snails, gacha, breed, catalog)
- `artifacts/rock-snail-garden/src/pages/` — frontend pages (garden, gacha, breed, catalog)

## Architecture decisions

- Single-player: always player id=1, auto-created on first request
- Crystal growth computed dynamically from elapsed time × happiness (not stored) — no background jobs needed
- Needs (hunger, thirst, energy) decay computed on-the-fly from timestamps using `decayNeeds()` in gameData.ts
- All API logic lives in route files; enrichSnail() in snails.ts is the canonical snail serializer
- Gacha probabilities based on real geological rarity (Kimberlite 1%, Komatiite 0.5%, common rocks 60% split)
- When both parents are rare/legendary, 15% chance of legendary offspring

## Product

- **Garden**: care for your snails — feed (10 biologically accurate foods), mist, gently pet, harvest crystals for gems, rename them
- **Discovery**: spend gems to pull new snails (1 pull: 100 gems, 10 pulls: 900 gems), weighted by real geological rarity
- **Nursery**: breed any two snails for 50 gems to produce offspring with inherited rock type, blended colors, 6hr cooldown
- **Field Guide**: encyclopedia of all 23 rock types (with descriptions), 10 foods (with biology notes), and gacha rates

## Gotchas

- After changing `lib/db/src/schema/`, run `pnpm run typecheck:libs` THEN `pnpm --filter @workspace/db run push`
- After changing `lib/api-spec/openapi.yaml`, run `pnpm --filter @workspace/api-spec run codegen`
- The API server uses esbuild (not tsc) so it builds even with type errors, but always fix them for correctness
- Crystal harvest resets `lastFedAt` as a harvest timestamp for the growth clock reset

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
