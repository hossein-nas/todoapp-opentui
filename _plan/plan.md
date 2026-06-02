# OpenTUI Todo Monorepo - Comprehensive Architectural Plan

## 1. Monorepo Structure (`pnpm` + `Turborepo`)

The monorepo is managed using `pnpm workspaces` and automated using `Turborepo` for parallel builds, linting, and development workflows.

```text
├── apps/
│   ├── auth/           # OpenAuth Server (Hono/Node, Port 3002)
│   ├── api/            # Headless API (Hono + better-sqlite3 + Drizzle, Port 3001)
│   └── tui/            # OpenTUI Client (React/TS, compiled/run via Bun)
├── packages/
│   ├── tsconfig/       # Shared TypeScript configurations
│   └── eslint-config/  # Shared ESLint configurations (Flat Config style)
├── docker-compose.yml  # Self-hosted Docker configuration for OpenAuth
├── pnpm-workspace.yaml # Workspace package layout
├── turbo.json          # Turborepo build pipeline
└── package.json        # Root workspace configuration
```

---

## 2. Shared Packages (`packages/`)

### A. TypeScript Config (`packages/tsconfig`)
Exports standard ESM configuration for modern ESNext runtimes.

### B. ESLint Config (`packages/eslint-config`)
Uses modern flat config style (`eslint.config.js`). It exports configuration arrays using Flat Config standards (no legacy `extends` or `plugins` blocks).

---

## 3. Self-Hosted Authentication (`apps/auth`)

### Core Stack
* **Framework**: `Hono` with `@hono/node-server`
* **Library**: `@openauthjs/openauth`
* **Storage**: `MemoryStorage({ persist: "/data/persist.json" })` which backups session and credential states to a file mounted via Docker volume.
* **Subjects**: Define standard claims representing logged-in users:
  ```typescript
  export const subjects = createSubjects({
    user: object({
      id: string(),
      email: string(),
    }),
  });
  ```
* **Providers**: `PasswordProvider` with built-in themeable `PasswordUI`.

---

## 4. Headless API Backend (`apps/api`)

### Core Stack
* **Framework**: `Hono` on port 3001
* **Database**: `better-sqlite3` + `Drizzle ORM`
* **Authentication Middleware**: Verifies incoming bearer tokens against the self-hosted OpenAuth server using the `@openauthjs/openauth/client` SDK.

### Database Schema (`src/db/schema.ts`)
* `users`
  * `id`: `text` (primary key, federated matching OpenAuth user id/email)
  * `email`: `text`
  * `createdAt`: `timestamp`
* `todos`
  * `id`: `text` (primary key)
  * `userId`: `text` (references `users.id`)
  * `parentId`: `text` (self-referencing nullable, supporting infinite subtasks nesting)
  * `title`: `text`
  * `description`: `text` (markdown format)
  * `completed`: `boolean`
  * `priority`: `enum('low', 'medium', 'high')`
  * `dueDate`: `timestamp` (nullable)
  * `createdAt`: `timestamp`
* `tags`
  * `id`: `text` (primary key)
  * `userId`: `text` (references `users.id`)
  * `name`: `text`
  * `color`: `text` (hex format)
* `todos_tags`
  * Join table for many-to-many relationship of todos and tags.

---

## 5. Terminal User Interface with OpenTUI (`apps/tui`)

### Core Stack
* **Framework**: React 18+
* **Renderer**: Native OpenTUI core (`@opentui/core` & `@opentui/react`) via Bun
* **RPC Connection**: Hono RPC Client for type-safe server requests.

### Authentication Flow (PKCE)
1. TUI launches a temporary local server on port 4000 (`http://localhost:4000/callback`).
2. TUI generates PKCE code challenge and verifier.
3. Opens the default browser to the OpenAuth authorization endpoint on port 3002.
4. User logs in/registers using email/password.
5. Redirects to `http://localhost:4000/callback?code=...`.
6. TUI captures the code, shuts down the listener, exchanges it with the verifier for access/refresh tokens.
7. Saves tokens in `~/.todo-opentui-tokens.json` for subsequent session persistence.

### Interface Details
* **Dual-Pane UI**: Split view with sidebar containing tag navigation (left) and task tree checklist (right).
* **Keyboard Shortcuts**: Focus management via Tab, cursor navigation via arrows, toggling with Space, adding with `a`, editing with `e`, deleting with `d`, viewing/editing details modal with `v`.
* **Markdown Viewer/Editor**: Opens a focus popup containing a scrolling Markdown representation of descriptions, and edit mode focuses a native OpenTUI `<textarea>`.
