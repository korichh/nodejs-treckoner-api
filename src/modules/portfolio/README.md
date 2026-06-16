# Portfolio Module

Manages the full lifecycle of user portfolios: creation, retrieval, update, soft deletion, restore, and selection. Each portfolio is scoped to one user and typed as either **Spot** or **Futures**, which determines which trades and calculators are available within it.

## Base Path

```
/api/portfolios
```

## Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/api/portfolios` | List all active portfolios for the current user | Bearer + cookie |
| GET | `/api/portfolios/deleted` | List soft-deleted portfolios for the current user | Bearer + cookie |
| GET | `/api/portfolios/selected` | Get the currently selected portfolio | Bearer + cookie |
| GET | `/api/portfolios/:id` | Get a single portfolio by ID | Bearer + cookie |
| POST | `/api/portfolios` | Create a new portfolio | Bearer + cookie |
| PATCH | `/api/portfolios/:id` | Update portfolio name or description | Bearer + cookie |
| DELETE | `/api/portfolios/:id` | Soft-delete a portfolio | Bearer + cookie |
| POST | `/api/portfolios/:id/select` | Set a portfolio as the selected one | Bearer + cookie |
| POST | `/api/portfolios/:id/restore` | Restore a soft-deleted portfolio | Bearer + cookie |

All endpoints require `authenticate` + `checkAccess` + `checkPermission({ role: User, plan: Free })`.

> **Route ordering note:** `/deleted` and `/selected` are registered before `/:id` so Fastify matches them as static segments rather than treating `deleted`/`selected` as ID values.

---

## GET /api/portfolios

Returns a paginated list of the current user's active (non-deleted) portfolios along with the total active count.

### Query Parameters

```typescript
type ListPortfoliosQuery = {
  cursor?: string;        // cursor ID for next page
  limit?: number;         // 1–100, default 20
  type?: "spot" | "futures";
  search?: string;        // case-insensitive name match, 1–100 chars
}
```

### Response

**Status:** 200 OK

```typescript
type ListPortfoliosResponse = {
  message: string;
  data: {
    items: PortfolioItem[];
    total: number;       // total active portfolios (ignores pagination)
    nextCursor: string | null;
  };
}
```

---

## GET /api/portfolios/deleted

Returns a paginated list of the current user's soft-deleted portfolios along with the total deleted count. Items include `deletedAt` and will be permanently purged 7 days after deletion.

### Query Parameters

```typescript
type ListDeletedPortfoliosQuery = {
  cursor?: string;  // cursor ID for next page
  limit?: number;   // 1–100, default 20
}
```

### Response

**Status:** 200 OK

```typescript
type ListDeletedPortfoliosResponse = {
  message: string;
  data: {
    items: DeletedPortfolioItem[];   // includes deletedAt: Date | null
    total: number;                   // total deleted portfolios (ignores pagination)
    nextCursor: string | null;
  };
}
```

---

## GET /api/portfolios/selected

Returns the user's currently selected portfolio. Returns `null` in `data` if no portfolio has been selected yet.

### Response

**Status:** 200 OK

```typescript
type GetSelectedPortfolioResponse = {
  message: string;
  data: PortfolioItem | null;  // null if no portfolio is selected
}
```

---

## GET /api/portfolios/:id

### Params

```typescript
type PortfolioParam = { id: string }  // UUID
```

### Response

**Status:** 200 OK

```typescript
type GetPortfolioResponse = {
  message: string;
  data: PortfolioItem;
}
```

### Errors

| Status | Message | Trigger |
|--------|---------|---------|
| 404 | `"Portfolio not found"` | ID does not exist, belongs to another user, or is soft-deleted |

---

## POST /api/portfolios

### Body

```typescript
type CreatePortfolioBody = {
  name: string;           // 1–100 chars
  type: "spot" | "futures";
  description?: string;   // up to 500 chars
}
```

### Response

**Status:** 201 Created

```typescript
type CreatePortfolioResponse = {
  message: string;
  data: PortfolioItem;
}
```

---

## PATCH /api/portfolios/:id

At least one field must be provided. Pass `description: null` to clear it.

### Body

```typescript
type UpdatePortfolioBody = {
  name?: string;               // 1–100 chars
  description?: string | null; // up to 500 chars, null clears it
}
```

### Response

**Status:** 200 OK

```typescript
type UpdatePortfolioResponse = {
  message: string;
  data: PortfolioItem;
}
```

### Errors

| Status | Message | Trigger |
|--------|---------|---------|
| 404 | `"Portfolio not found"` | ID does not exist, belongs to another user, or is soft-deleted |

---

## DELETE /api/portfolios/:id

Soft-deletes the portfolio by setting `deletedAt` to the current UTC timestamp. The record is excluded from all active queries immediately but is **not physically removed until 7 days later** by the background purge job.

**Restriction:** a user must always have at least one active portfolio. Deleting the last one returns `400`.

### Response

**Status:** 200 OK

```typescript
type DeletePortfolioResponse = {
  message: string;
}
```

### Errors

| Status | Message | Trigger |
|--------|---------|---------|
| 404 | `"Portfolio not found"` | ID does not exist, belongs to another user, or is soft-deleted |
| 400 | `"Cannot delete your last portfolio"` | User has only one active portfolio remaining |

---

## POST /api/portfolios/:id/select

Sets the given portfolio as the user's currently selected one. Only active (non-deleted) portfolios can be selected. The selection is persisted in `UserPreferences.lastPortfolioId`.

### Params

```typescript
type PortfolioParam = { id: string }  // UUID
```

### Response

**Status:** 200 OK

```typescript
type SelectPortfolioResponse = {
  message: string;
  data: PortfolioItem;
}
```

### Errors

| Status | Message | Trigger |
|--------|---------|---------|
| 404 | `"Portfolio not found"` | ID does not exist, belongs to another user, or is soft-deleted |

---

## POST /api/portfolios/:id/restore

Restores a soft-deleted portfolio by clearing its `deletedAt`. Only portfolios currently in the deleted state can be restored.

### Params

```typescript
type PortfolioParam = { id: string }  // UUID
```

### Response

**Status:** 200 OK

```typescript
type RestorePortfolioResponse = {
  message: string;
  data: PortfolioItem;
}
```

### Errors

| Status | Message | Trigger |
|--------|---------|---------|
| 404 | `"Portfolio not found"` | ID does not exist, belongs to another user, or is active (not deleted) |

---

## Soft Delete & Purge Lifecycle

```
User calls DELETE /api/portfolios/:id
  │
  ├─ portfolioRepository.softDeletePortfolio(id, userId)
  │     └─ sets deletedAt = now (UTC)
  │
  │  [portfolio immediately excluded from all active list/get queries]
  │  [portfolio appears in GET /api/portfolios/deleted during grace period]
  │
  ├─ User calls POST /api/portfolios/:id/restore   [optional, within grace period]
  │     └─ portfolioRepository.restorePortfolio(id, userId)
  │           └─ clears deletedAt = null
  │
  └─ Background job (scheduled, runs daily)
        └─ portfolioRepository.purgeExpiredPortfolios()
              └─ hard-deletes where deletedAt ≤ now - 7 days
                 (cascades to all trades and trade_tags for that portfolio)
```

> **TODO:** Wire `purgeExpiredPortfolios()` into the worker via a BullMQ repeatable job or a cron-style scheduler. The method is implemented in the repository and ready to call.

---

## Shared Types

```typescript
type PortfolioItem = {
  id: string;
  name: string;
  type: "spot" | "futures";
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

type DeletedPortfolioItem = PortfolioItem & {
  deletedAt: Date | null;
}
```

---

## Architecture

### Layer Responsibilities

| Layer | File | Responsibility |
|-------|------|----------------|
| Route | `portfolio.route.ts` | Registers Fastify routes with Zod schemas and permission guards |
| Handler | `portfolio.handler.ts` | Thin adapter — extracts `request.userInfo`, `params`, `query`, `body`; delegates to service |
| Service | `portfolio.service.ts` | Business logic: pagination, filter building, ownership checks, last-portfolio guard |
| Repository | `portfolio.repository.ts` | All Prisma calls — no direct Prisma usage in service |
| Filter | `src/lib/domain/portfolio/portfolio.filter.ts` | Builds `Prisma.PortfolioWhereInput` from query params |

### Flow

```
Client
  │
  ├─GET /api/portfolios ────────► PortfolioHandler.listPortfolios
  │                                    │
  │                                    ├─ buildPortfoliosFilter(query)
  │                                    └─ Promise.all([
  │                                         portfolioRepository.findPortfoliosByUser(userId, { cursor, limit, where }),
  │                                         portfolioRepository.countActiveByUser(userId)
  │                                       ])
  │
  ├─GET /api/portfolios/deleted ─► PortfolioHandler.listDeletedPortfolios
  │                                    │
  │                                    └─ Promise.all([
  │                                         portfolioRepository.findDeletedPortfoliosByUser(userId, { cursor, limit }),
  │                                         portfolioRepository.countDeletedByUser(userId)
  │                                       ])
  │
  ├─GET /api/portfolios/selected ► PortfolioHandler.getSelectedPortfolio
  │                                    │
  │                                    └─ portfolioRepository.findSelectedPortfolio(userId)
  │                                         ├─ userPreferences.lastPortfolioId lookup
  │                                         └─ portfolio.findUnique({ deletedAt: null })
  │
  ├─POST /api/portfolios ────────► PortfolioHandler.createPortfolio
  │                                    │
  │                                    └─ portfolioRepository.createPortfolio(userId, input)
  │
  ├─POST /api/portfolios/:id/select ► PortfolioHandler.selectPortfolio
  │                                    │
  │                                    ├─ portfolioRepository.findPortfolioById(id, userId)  [must be active]
  │                                    └─ portfolioRepository.selectPortfolio(userId, id)    [upsert prefs]
  │
  ├─POST /api/portfolios/:id/restore ► PortfolioHandler.restorePortfolio
  │                                    │
  │                                    ├─ portfolioRepository.findDeletedPortfolioById(id, userId)  [must be deleted]
  │                                    └─ portfolioRepository.restorePortfolio(id, userId)          [clears deletedAt]
  │
  └─DELETE /api/portfolios/:id ──► PortfolioHandler.deletePortfolio
                                       │
                                       ├─ portfolioRepository.findPortfolioById(id, userId)  [ownership + existence]
                                       ├─ portfolioRepository.countActiveByUser(userId)       [last-portfolio guard]
                                       └─ portfolioRepository.softDeletePortfolio(id, userId) [sets deletedAt]
```

### Dependencies

#### `createPortfolioService`

| Cradle Key | Type | Purpose |
|------------|------|---------|
| `portfolioRepository` | `PortfolioRepository` | All portfolio DB operations |

#### `createPortfolioHandler`

| Cradle Key | Type | Purpose |
|------------|------|---------|
| `portfolioService` | `PortfolioService` | Delegates all logic |

---

## Validation Schemas

Defined in `src/lib/validation/portfolio/portfolio.schema.ts`.

```typescript
// GET /api/portfolios
const listPortfoliosQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.enum(PortfolioTypeEnum).optional(),
  search: z.string().trim().min(1).max(100).optional(),
});

// GET /api/portfolios/deleted
const listDeletedPortfoliosQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// POST /api/portfolios
const createPortfolioBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  type: z.enum(PortfolioTypeEnum),
  description: z.string().trim().max(500).optional(),
});

// PATCH /api/portfolios/:id
const updatePortfolioBodySchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: "At least one field must be provided",
});
```

---

## Repository Methods

### `PortfolioRepository` (`src/database/repositories/portfolio/portfolio.repository.ts`)

| Method | Signature | Description |
|--------|-----------|-------------|
| `findPortfoliosByUser` | `(userId, { cursor, limit, where? }) => Promise<{ items, nextCursor }>` | Cursor-paginated list of active portfolios; applies caller-supplied filter |
| `findPortfolioById` | `(id, userId) => Promise<PortfolioSelect \| null>` | Single active portfolio scoped to user; excludes soft-deleted |
| `findDeletedPortfoliosByUser` | `(userId, { cursor, limit }) => Promise<{ items, nextCursor }>` | Cursor-paginated list of soft-deleted portfolios for the user |
| `findDeletedPortfolioById` | `(id, userId) => Promise<DeletedPortfolioSelect \| null>` | Single soft-deleted portfolio scoped to user; excludes active |
| `findSelectedPortfolio` | `(userId) => Promise<PortfolioSelect \| null>` | Resolves `UserPreferences.lastPortfolioId` then fetches the active portfolio; returns null if none selected |
| `countActiveByUser` | `(userId) => Promise<number>` | Count of non-deleted portfolios for the user |
| `countDeletedByUser` | `(userId) => Promise<number>` | Count of soft-deleted portfolios for the user |
| `createPortfolio` | `(userId, input) => Promise<PortfolioSelect>` | Insert a new portfolio |
| `updatePortfolio` | `(id, userId, input) => Promise<PortfolioSelect>` | Update name/description; only touches non-deleted records |
| `softDeletePortfolio` | `(id, userId) => Promise<void>` | Sets `deletedAt = now (UTC)`; record stays in DB |
| `restorePortfolio` | `(id, userId) => Promise<PortfolioSelect>` | Clears `deletedAt`; returns the restored portfolio |
| `selectPortfolio` | `(userId, portfolioId) => Promise<void>` | Upserts `UserPreferences.lastPortfolioId` to the given portfolio |
| `purgeExpiredPortfolios` | `() => Promise<void>` | Hard-deletes records where `deletedAt ≤ now − 7 days`; called by background job only |
