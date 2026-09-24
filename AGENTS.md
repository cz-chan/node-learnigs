# AGENTS.md

This file provides guidance to coding agents working with code in this repository.

## What this repo is

Personal Node.js course workspace. Each numbered folder (`01-fundamentos` … `13-restAPI-websockets`) is a **standalone project** with its own `package.json`, lockfile, `tsconfig`, `.env` and `node_modules`. No root package, no workspace linking. Always `cd` into the lesson folder before running anything. Later folders often start as a copy of an earlier one (e.g. `09` → `09.1` → `09.2` → `09.3`), so similar files exist in many places — edit only the folder being worked on.

Code comments and docs are in Spanish.

**Teaching mode:** the user is learning. Explain the _why_ and where things go; don't write/edit their code unless explicitly asked.

## Commands (run inside a lesson folder, pnpm)

- `pnpm dev` — `node --watch src/app.ts` (Node 24 runs TS directly via type stripping, no tsx/ts-node; `06-NOC` uses `tsx watch`). Projects with a `docker-compose.yml` (06, 08.2, 09.x) bring DB containers up first and stop them on exit.
- `pnpm build` / `pnpm start` — `tsc -p tsconfig.build.json` into `dist/`, then run `dist/app.js`.
- `pnpm typecheck` — `tsc --noEmit` (where defined).
- `pnpm seed:db` — seed Mongo (09.2, 09.3).
- `pnpm netlify:dev` — 11-serverless functions in `netlify/functions/`.

Tests (Jest + ts-jest ESM) exist only in `04-testing`, `05-multiplication`, `06-NOC`, `08.2-RESTFull-postgres`:

- `pnpm test` — in 06/08.2 this first recreates the test DB containers (`docker-compose.test.yml` + `.env.test`) and, in 08.2, applies Prisma schema to the test DB.
- Single test: `NODE_OPTIONS=--experimental-vm-modules pnpm exec jest path/to/file.test.ts` (or `pnpm test -- path/to/file.test.ts`; `-t "name"` to filter). Tests live in `test/` mirroring `src/`.

## TypeScript conventions (shared tsconfig)

`module: nodenext`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `allowImportingTsExtensions` + `rewriteRelativeImportExtensions`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`. Consequences:

- Relative imports use the `.ts` extension (`import { envs } from "./config/envs.ts"`).
- No enums, namespaces, or constructor parameter properties (not erasable) — declare fields explicitly.
- Type-only imports must use `import type` / `type` modifiers.

## Architecture (lessons 05+)

Clean-architecture layering, reused across lessons:

- `src/app.ts` — entry: builds `Server` with envs + `AppRoutes.routes`, starts it.
- `src/config/` — `envs.ts` (loads `.env` via `process.loadEnvFile()`, validates with `getString/getNumber/getPort…` helpers, exports `envs` const), adapters wrapping libs (bcrypt, jwt, uuid, file-upload, storage), `regex.ts`.
- `src/domain/` — entities, DTOs (static `create()` returning `[error, dto]`), `CustomError`, abstract datasources/repositories, use-cases, interfaces.
- `src/infrastructure/` — datasource/repository implementations (fs, Mongo, Postgres).
- `src/data/` — DB init (mongoose models, Prisma), seeds.
- `src/presentation/` — `server.ts` (Express 5 class: middlewares, static `public/`, SPA fallback for non-`/api` routes), `routes.ts` root router, per-feature `routes.ts` + `controller.ts`, `services/` injected into controllers, middlewares.

Notable per-lesson specifics:

- `06-NOC`: cron-based service monitor logging to fs/Mongo/Postgres (Prisma 7 with `@prisma/adapter-pg`, client generated to `generated/`); email logs via nodemailer.
- `08.2-RESTFull-postgres`: Prisma 8 (rc) contract-based ORM (`src/prisma/contract.*`, `db.ts`). Use `db.orm.public.<Model>` — the flat `db.orm.<Model>` accessor is undefined. `contractJson` is JSON round-tripped on purpose (Jest realm issue). Route tests use supertest against `test/test-server.ts`.
- `09.x`: Mongo user store — JWT auth middleware, categories/products with pagination, seeding, file uploads to `uploads/`.
- `10.x`: GitHub → Discord webhooks; `10.1` verifies GitHub SHA-256 signature in middleware.
- `13-restAPI-websockets`: ticket queue. Express app is wrapped in `http.createServer`; `WssService` (singleton, `ws`, path `/ws`) is initialized on that server **before** routes are attached via `server.setRoutes()`. `TicketService` holds in-memory state and broadcasts changes via its injected `WssService` (`sendMessage(type, payload)`). Vanilla-JS frontend in `public/`.

## Running servers

If you start a server to verify something, kill it in the same step. Don't kill the user's own `pnpm dev`/`node --watch` process (check parent PID before killing anything on a port). REST lessons' `predev` kills port 8080.
