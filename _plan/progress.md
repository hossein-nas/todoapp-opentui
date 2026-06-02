# Project Progress & Status (Updated)

## What Has Been Done (Completed)

### 1. Workspace Scaffolding ✅
- **`pnpm-workspace.yaml`**: Multi-package workspace for `apps/*` and `packages/*`
- **`turbo.json`**: Build pipeline with `build`, `lint`, `dev` tasks
- **`package.json`** (root): Root package with `turbo` dev dependency and workspace scripts
- **`packages/tsconfig/`**: Shared TypeScript configuration (`base.json`) with ESNext/Bundler target
- **`packages/eslint-config/`**: Modern flat ESLint config with `@eslint/js`, `typescript-eslint`, `eslint-plugin-react`, `eslint-plugin-react-hooks`
- **`pnpm install`**: Workspace dependencies fully installed and linked

### 2. OpenAuth Server ✅
- **`apps/auth/package.json`**: Package definition with `@openauthjs/openauth`, `@hono/node-server`, `hono`, `valibot`
- **`apps/auth/issuer.ts`**: Full authentication server with `authorizer()`, `PasswordAdapter`, `PasswordUI`, `MemoryStorage` with persist
- **`apps/auth/Dockerfile`**: Multi-stage Docker build for production deployment
- **Compiles without errors** ✅

### 3. Docker Compose ✅
- **`/docker-compose.yml`**: Single service configuration for OpenAuth with volume-mounted persist data
- **`docker-compose.yml`** at root building from `apps/auth/Dockerfile`

### 4. API Backend (`apps/api`) ✅
- **`apps/api/package.json`**: Hono, Drizzle ORM, better-sqlite3, OpenAuth client
- **`apps/api/src/db/schema.ts`**: Full schema with `users`, `todos` (self-referencing `parentId` for nesting), `tags`, `todos_tags` (M2M) tables
- **`apps/api/src/db/index.ts`**: Drizzle client with SQLite via better-sqlite3 (WAL mode, foreign keys)
- **`apps/api/src/db/migrate.ts`**: Migration runner script
- **`apps/api/drizzle.config.ts`**: Drizzle Kit configuration
- **`apps/api/src/middleware/auth.ts`**: Token verification against OpenAuth server with federated user auto-sync
- **`apps/api/src/index.ts`**: Full CRUD API with routes for todos (GET, POST, PATCH, DELETE) and tags, plus tag assignment
- **Migrations generated and applied** ✅ — SQLite DB at `apps/api/data/todo.db`
- **Health endpoint verified** ✅ — `GET /api/health` returns `{"status":"ok"}`

### 5. OpenTUI Terminal Client (`apps/tui`) ✅
- **`apps/tui/package.json`**: `@opentui/core`, `@opentui/react`, `react`, `@openauthjs/openauth`
- **`apps/tui/tsconfig.json`**: JSX configured for `@opentui/react`
- **`apps/tui/src/utils/auth.ts`**: PKCE OAuth login flow — temporary Bun HTTP server on port 4000, browser redirect, token exchange, token persistence to `~/.todo-opentui-tokens.json`
- **`apps/tui/src/App.tsx`**: Full dual-pane TUI interface:
  - Left sidebar: Inbox, Today, Completed views + dynamic tags list
  - Right panel: Filtered todo list with priority coloring
  - Detail overlay: Markdown viewer with `syntaxStyle="catppuccin"` via `<markdown>`
  - Keyboard shortcuts: Tab (pane switch), Arrows (nav), Space (toggle), v (view details), d (delete), ESC/q (close detail)
- **`apps/tui/src/index.tsx`**: Entry point — loads saved tokens or initiates PKCE login, then renders OpenTUI React app
- **Compiles and runs with Bun** ✅ (Bun-native, OpenTUI doesn't ship TypeScript declarations)

## Current State by Component

| Component | Status | Details |
|-----------|--------|---------|
| TurboRepo / pnpm workspace | ✅ Complete | Working |
| Shared TSConfig | ✅ Complete | Bundler module resolution |
| Shared ESLint | ✅ Complete | Flat config |
| OpenAuth Server (`apps/auth`) | ✅ Complete | Compiles, Dockerfile ready |
| Docker Compose | ✅ Complete | `docker-compose.yml` at root |
| API Backend (`apps/api`) | ✅ Complete | Hono + Drizzle + SQLite, health verified |
| OpenTUI Client (`apps/tui`) | ✅ Complete | Bun-exclusive, compiles + runs |
| Integration tests | ❌ Not started | |

## Remaining Tasks

### Phase 6: Verification & Polish
- [x] End-to-end integration test (start services, authenticate, CRUD todos)
- [x] Add interactive add/edit forms in TUI (`a` to add, `e` to edit)
- [ ] TUI: Tree view for nested subtasks (infinite indent)
- [ ] TUI: Refresh token on expiry (auto-refresh via OpenAuth client)

## ✅ Full Stack Verified (2026-06-02)
- `pnpm dev` starts all 3 apps concurrently via Turbo
- `better-sqlite3` rebuilt for Node.js v22.22.3 (was compiled for v20)
- Auth registers users via browser UI, verification codes appear in auth terminal
- API rejects unauthenticated requests, accepts valid tokens
- TUI connects to API, loads todos, renders dual-pane dashboard

## Docker Build Fix
- **Problem**: Node.js v20 + pnpm v11 incompatible (pnpm v11 needs Node 22+)
- **Fix**: Pinned pnpm to v10 via `corepack prepare pnpm@10 --activate`
- **Problem**: `tsx` cannot resolve `@openauthjs/openauth` ESM exports (CJS/ESM cycle)
- **Fix**: Pre-compile TypeScript via `tsc` in builder stage, run compiled `.js` with plain `node`
- **Result**: Docker build succeeds, OpenAuth responds on `http://localhost:3002/.well-known/oauth-authorization-server`

## API Test Results (Verified)
- `GET /api/health` → `{"status":"ok"}` ✅
- Unauthenticated → `{"error":"Unauthorized: Missing token"}` (401) ✅
- Invalid token → `{"error":"Unauthorized: Invalid or expired token"}` (401) ✅

## Key Architecture Decisions & Learnings

1. **OpenAuth v0.1.2 uses `authorizer` not `issuer`** — broke on upgrade from beta
2. **`better-sqlite3` requires native compilation** — pnpm blocks build scripts by default in v10; used `pnpm.onlyBuiltDependencies` in `package.json` + manual `node-gyp rebuild` to fix
3. **OpenTUI v0.3.1 is Bun-exclusive** — TUI app uses `bun add` for dependencies independently from pnpm workspace; works alongside pnpm-managed packages
4. **OpenTUI doesn't ship TypeScript declarations** — `tsc` will fail; use `bun run` directly for development
5. **OpenAuth PKCE API changed** — `authorize()` now returns `{ challenge: { state, verifier? }, url }` instead of separate `pkce()` method
6. **Self-referencing `parentId` in todos** enables infinite nesting; TUI currently lists flat but API supports tree structure
7. **Node/pnpm pinned via Volta** — `"volta": { "node": "22.22.3", "pnpm": "10.34.1" }` ensures consistent versions across dev environments

## Turbo Pipeline (`pnpm dev`)

`pnpm dev` runs all 3 apps in parallel via Turborepo:

| App | Port | Command |
|-----|------|---------|
| `auth` | 3002 | `node --import tsx issuer.ts` |
| `api` | 3001 | `tsx watch src/index.ts` |
| `tui` | terminal | `bun run --watch src/index.tsx` |

For local development, run `docker compose down` first to free port 3002, then `pnpm dev`.

## OpenAuth Password Management

OpenAuth's `PasswordUI` provides a full browser-based UI. Here's how to use it:

### Register a new user
1. Start the auth server (via `pnpm dev` or Docker)
2. TUI will open a browser to `http://localhost:3002/authorize?...`
3. Click **Register** on the OpenAuth UI
4. Enter email + password
5. Verification code appears in the terminal (console log from `sendCode`)
6. Enter the code → user is registered and logged in

### Change password / Forgot password
- The OpenAuth `PasswordUI` has a built-in **"Forgot password"** link on the login form
- It sends a verification code via the `sendCode` callback (same console.log)
- Enter the code, then set a new password

### Where codes appear
- **Docker mode**: `docker compose logs openauth`
- **Local dev (`pnpm dev`)**: In the `auth` terminal output
- The `sendCode` callback in `apps/auth/issuer.ts` currently just does `console.log`. For production, replace it with an actual email sending service.

### No built-in admin panel
OpenAuth doesn't have a dashboard to list/manage users. User data is stored in `/data/persist.json` (Docker volume) or `./persist.json` (local dev). You can view/delete this file to reset all users.
