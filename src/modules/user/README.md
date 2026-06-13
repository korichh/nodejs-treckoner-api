# User Module

API module for retrieving the currently authenticated user's profile. Provides a single endpoint that returns full account details — identity, verification status, platform role, and payment plan — for the caller identified by their active session tokens.

## Base Path

```
/api/users
```

## Endpoints

| Method | Path  | Description                          | Auth     |
|--------|-------|--------------------------------------|----------|
| GET    | `/me` | Get the authenticated user's profile | Required |

---

## GET /me

Returns the full profile of the currently authenticated user. The user is identified via the JWT access token in the `Authorization` header and the refresh token stored in the `refresh_token` cookie. Both must be valid and non-expired.

### Request

**Headers:**

| Header          | Type   | Required | Description                                  |
|-----------------|--------|----------|----------------------------------------------|
| `Authorization` | string | Yes      | Bearer access token — `Bearer <access_token>` |
| `Cookie`        | string | Yes      | Must include a valid `refresh_token` cookie   |

**Body:** None.

### Response

**Status:** `200 OK`

**Content-Type:** `application/json`

```typescript
type GetMeResponse = {
    message: string;   // "User retrieved"
    data: {
        id:           string;           // UUID v4
        email:        string;           // Normalized email address
        firstName:    string;
        lastName:     string;
        isVerified:   boolean;          // Whether email verification is complete
        platformRole: PlatformRoleEnum; // "admin" | "user"
        paymentPlan:  PaymentPlanEnum;  // "free" | "premium" | "business"
    };
};
```

**Example:**

```json
{
    "message": "User retrieved",
    "data": {
        "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        "email": "jane.doe@example.com",
        "firstName": "Jane",
        "lastName": "Doe",
        "isVerified": true,
        "platformRole": "user",
        "paymentPlan": "free"
    }
}
```

### Errors

| Status | Error Code | Message                       | Cause                                                                     |
|--------|------------|-------------------------------|---------------------------------------------------------------------------|
| 401    | `401`      | `Missing auth token`          | `refresh_token` cookie is absent                                          |
| 401    | `401`      | `Invalid auth token provided` | `refresh_token` not found in DB, expired, or JWT verification failed      |
| 401    | `401`      | `Missing auth header`         | `Authorization` header is absent after refresh token validation passes    |
| 401    | `401`      | `Missing auth token`          | `Authorization` header present but Bearer token part is missing           |
| 401    | `401`      | `Invalid auth token provided` | Access token JWT verification failed or token type is not `access`        |
| 401    | `401`      | `Invalid auth token provided` | User referenced in access token payload no longer exists in the database  |
| 404    | `404`      | `User not found`              | User ID from the verified token exists as a session but the record is gone |
| 500    | `500`      | `Internal Server Error`       | Unexpected server-side failure                                            |

---

## Error Responses

All errors follow the standard Fastify/`@fastify/error` envelope:

```typescript
type ErrorResponse = {
    statusCode: number;
    code:       string;   // Matches statusCode as a string, e.g. "401", "404"
    error:      string;   // HTTP status text, e.g. "Unauthorized", "Not Found"
    message:    string;   // Human-readable description of what went wrong
};
```

**Example 401:**

```json
{
    "statusCode": 401,
    "code": "401",
    "error": "Unauthorized",
    "message": "Missing auth token"
}
```

**Example 404:**

```json
{
    "statusCode": 404,
    "code": "404",
    "error": "Not Found",
    "message": "User not found"
}
```

**Example 500 (generic):**

```json
{
    "statusCode": 500,
    "code": "500",
    "error": "Internal Server Error",
    "message": "Internal Server Error"
}
```

> Unexpected errors (those without a `statusCode` property) are caught by the global error handler in `src/plugins/error.ts`, logged server-side, and returned to the client as the generic 500 body above. The original error message is never leaked to the client.

---

## Architecture

```
HTTP Request
     │
     ▼
┌──────────────────────────────────────────────────────┐
│  Fastify Route  (user.route.ts)                      │
│  GET /api/users/me                                   │
│  preHandler: [fastify.authenticate]                  │
│    ├─ Validates refresh_token cookie (DB lookup)     │
│    ├─ Verifies refresh JWT (type === "refresh")      │
│    ├─ Validates Authorization header                 │
│    ├─ Verifies access JWT (type === "access")        │
│    └─ Loads user from DB → attaches request.userInfo │
└──────────────────┬───────────────────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  UserHandler  (user.handler.ts)                      │
│  getMe()                                             │
│    └─ Passes request.userInfo to UserService         │
└──────────────────┬───────────────────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  UserService  (user.service.ts)                      │
│  getMe({ userInfo })                                 │
│    ├─ Calls userRepository.findUserById(userInfo.id) │
│    ├─ Throws NotFoundError if null                   │
│    └─ Returns { message, data: user }                │
└──────────────────┬───────────────────────────────────┘
                   │
                   ▼
┌──────────────────────────────────────────────────────┐
│  UserRepository  (user.repository.ts)                │
│  findUserById(id)                                    │
│    └─ prisma.user.findUnique({ where: { id },        │
│         select: userSelectFields })                  │
└──────────────────┬───────────────────────────────────┘
                   │
                   ▼
             PostgreSQL (via Prisma)
```

### Files

| File                                                                        | Role                                                             |
|-----------------------------------------------------------------------------|------------------------------------------------------------------|
| `src/modules/user/index.ts`                                                 | Module entry point; sets `autoPrefix = "/api/users"` and wires handler via DI |
| `src/modules/user/user.route.ts`                                            | Registers `GET /me` route with schema and `authenticate` preHandler |
| `src/modules/user/user.handler.ts`                                          | Thin handler; delegates to `UserService.getMe` and sends 200    |
| `src/modules/user/user.service.ts`                                          | Business logic; fetches user, throws `NotFoundError` if absent  |
| `src/lib/validation/user/user.schema.ts`                                    | Zod response schema and `GetMeResponse` type                    |
| `src/database/repositories/user/user.repository.ts`                        | Data access; `findUserById` and other user CRUD methods         |
| `src/database/repositories/user/user.repository.const.ts`                  | `userSelectFields` and `UserSelect` type                        |
| `src/lib/domain/auth/user-info.types.ts`                                    | `UserInfo` type attached to `request.userInfo` after auth       |
| `src/lib/domain/auth/token.types.ts`                                        | JWT payload types and `JwtType` enum                            |
| `src/lib/errors/errors.ts`                                                  | Error factories (`NotFoundError`, `UnauthorizedError`, etc.)    |
| `src/lib/localization/localization.ts`                                      | All user-facing message strings                                 |
| `src/plugins/jwt.ts`                                                        | Implements `fastify.authenticate` decorator                     |

---

## Validation Schemas

### `getMeResponseSchema` — `src/lib/validation/user/user.schema.ts`

```typescript
import { z } from "zod";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";

export const getMeResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        id:           z.uuid(),
        email:        z.email(),
        firstName:    z.string(),
        lastName:     z.string(),
        isVerified:   z.boolean(),
        platformRole: z.enum(PlatformRoleEnum),
        paymentPlan:  z.enum(PaymentPlanEnum),
    }),
});

export type GetMeResponse = z.infer<typeof getMeResponseSchema>;
```

This schema is used both for Fastify's response serialization and for OpenAPI (Swagger) documentation generation.

### Enums (from Prisma schema)

**`PlatformRoleEnum`** — the user's platform-level role:

| Value     | DB value  | Default |
|-----------|-----------|---------|
| `Admin`   | `"admin"` |         |
| `User`    | `"user"`  | Yes     |

**`PaymentPlanEnum`** — the user's subscription tier:

| Value      | DB value      | Default |
|------------|---------------|---------|
| `Free`     | `"free"`      | Yes     |
| `Premium`  | `"premium"`   |         |
| `Business` | `"business"`  |         |

---

## Repository Methods

`UserRepository` extends `BaseRepository<"user">` (generic Prisma delegate methods) and adds the following custom methods:

| Method                                             | Signature                                                                                 | Description                                                                          |
|----------------------------------------------------|-------------------------------------------------------------------------------------------|--------------------------------------------------------------------------------------|
| `findUserById`                                     | `(id: string) => Promise<UserSelect \| null>`                                             | Finds a user by UUID using `userSelectFields`                                        |
| `findUserByEmail`                                  | `(email: string) => Promise<UserSelect \| null>`                                          | Finds a user by email using `userSelectFields`                                       |
| `findUserForRegister`                              | `(email: string) => Promise<UserRegisterSelect \| null>`                                  | Finds a user by email with minimal fields for registration checks                   |
| `createUser`                                       | `(input: { email, firstName, lastName }) => Promise<UserSelect>`                          | Creates a standard (password-based) user                                             |
| `createOAuthUser`                                  | `(input: { email, firstName, lastName, provider, providerId }) => Promise<UserSelect>`    | Creates a user via OAuth, marks as verified, and creates the linked OAuthAccount     |
| `verifyUser`                                       | `(userId: string) => Promise<void>`                                                       | Sets `isVerified = true`                                                             |
| `setPassword`                                      | `(userId: string, passwordHash: string) => Promise<void>`                                 | Stores the initial password hash for an unset-password account                      |
| `resetPassword`                                    | `(userId: string, passwordHash: string) => Promise<void>`                                 | Updates password hash and deletes all tokens in a transaction (invalidates sessions) |
| `updatePaymentPlan`                                | `(userId: string, plan: PaymentPlanEnum) => Promise<void>`                                | Updates the user's payment plan (called by the billing module)                      |

**Base methods** inherited from `BaseRepository<"user">` (all delegate directly to Prisma):

`create`, `createMany`, `count`, `findUnique`, `findFirst`, `update`, `upsert`, `updateMany`, `delete`, `findMany`, `deleteMany`

### Select field projections

**`userSelectFields`** (used by most methods, type `UserSelect`):

```typescript
{
    id:           true,
    email:        true,
    firstName:    true,
    lastName:     true,
    passwordHash: true,
    isVerified:   true,
    platformRole: true,
    paymentPlan:  true,
    oauthAccounts: { select: { id: true } },
}
```

**`userRegisterSelectFields`** (used by `findUserForRegister`, type `UserRegisterSelect`):

```typescript
{
    id:            true,
    isVerified:    true,
    passwordHash:  true,
    oauthAccounts: { select: { id: true } },
}
```

---

## Dependencies

The user module is wired via [Awilix](https://github.com/jeffijoe/awilix) using factory functions and name-based injection. All names are registered in `src/types/di-container.type.ts`.

### `createUserHandler` (registered as `userHandler`)

| Parameter     | Cradle name     | Type          |
|---------------|-----------------|---------------|
| `userService` | `userService`   | `UserService` |

### `createUserService` (registered as `userService`)

| Parameter        | Cradle name      | Type             |
|------------------|------------------|------------------|
| `userRepository` | `userRepository` | `UserRepository` |

### `createUserRepository` (registered as `userRepository`)

| Parameter | Cradle name | Type          |
|-----------|-------------|---------------|
| `prisma`  | `prisma`    | `PrismaClient` |

### `fastify.authenticate` preHandler (from `src/plugins/jwt.ts`)

The route's `preHandler` uses the `authenticate` decorator, which itself depends on:

| Dependency       | Description                                         |
|------------------|-----------------------------------------------------|
| `fastify.config` | `APPLICATION_SECRET` used to verify JWTs            |
| `fastify.prisma` | Used to look up the token record and user record    |
| `fastify.jwt`    | Used to verify and decode access/refresh JWT values |

---

## Authentication Flow Detail

The `authenticate` preHandler (registered by `src/plugins/jwt.ts`) performs these steps in order before the handler is called:

1. Reads the `refresh_token` from `request.cookies`. Throws `401 Missing auth token` if absent.
2. Queries `prisma.token` for a record matching the token value with `expiresAt >= now()`. Throws `401 Invalid auth token provided` if not found or expired.
3. Verifies the refresh token JWT signature and checks `payload.type === JwtType.Refresh`. Throws `401 Invalid auth token provided` on failure.
4. Reads `request.headers.authorization`. Throws `401 Missing auth header` if absent.
5. Extracts the Bearer token (`Authorization: Bearer <token>`). Throws `401 Missing auth token` if the split produces no second part.
6. Verifies the access token JWT signature and checks `payload.type === JwtType.Access`. Throws `401 Invalid auth token provided` on failure.
7. Fetches the user from `prisma.user` using the `userInfo.id` embedded in the access token payload. Throws `401 Invalid auth token provided` if the user record no longer exists.
8. Calls `buildUserInfo(user)` and attaches the result to `request.userInfo`:

```typescript
type UserInfo = {
    id:           string;
    isVerified:   boolean;
    platformRole: PlatformRoleEnum;
    paymentPlan:  PaymentPlanEnum;
};
```

This `UserInfo` object is then passed by the handler to `UserService.getMe`.

---

## Usage Examples

### Get current user profile

```bash
curl -X GET https://api.example.com/api/users/me \
  -H "Authorization: Bearer <access_token>" \
  -H "Cookie: refresh_token=<refresh_token>"
```

**Success response (`200 OK`):**

```json
{
    "message": "User retrieved",
    "data": {
        "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        "email": "jane.doe@example.com",
        "firstName": "Jane",
        "lastName": "Doe",
        "isVerified": true,
        "platformRole": "user",
        "paymentPlan": "premium"
    }
}
```

**Missing cookie (`401`):**

```bash
curl -X GET https://api.example.com/api/users/me \
  -H "Authorization: Bearer <access_token>"
# No Cookie header — refresh_token is absent
```

```json
{
    "statusCode": 401,
    "code": "401",
    "error": "Unauthorized",
    "message": "Missing auth token"
}
```

**Missing Authorization header (`401`):**

```bash
curl -X GET https://api.example.com/api/users/me \
  -H "Cookie: refresh_token=<refresh_token>"
# No Authorization header
```

```json
{
    "statusCode": 401,
    "code": "401",
    "error": "Unauthorized",
    "message": "Missing auth header"
}
```

**Expired or invalid tokens (`401`):**

```bash
curl -X GET https://api.example.com/api/users/me \
  -H "Authorization: Bearer <expired_or_invalid_token>" \
  -H "Cookie: refresh_token=<expired_or_invalid_token>"
```

```json
{
    "statusCode": 401,
    "code": "401",
    "error": "Unauthorized",
    "message": "Invalid auth token provided"
}
```
