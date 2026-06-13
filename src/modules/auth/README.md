# Auth Module

Handles all authentication and authorization flows: email/password registration with OTP verification, credential-based login, JWT token lifecycle management (issue, refresh, revoke), password recovery, and Google OAuth 2.0.

## Base Path

```
/api/auth
```

## Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/register` | Start registration — sends OTP to email | None |
| POST | `/api/auth/verify-email` | Verify OTP code, receive verification token | None |
| POST | `/api/auth/resend-otp` | Re-send OTP to email | None |
| POST | `/api/auth/set-password` | Complete registration by setting a password | None (verification token) |
| POST | `/api/auth/login` | Log in with email + password | None |
| POST | `/api/auth/refresh` | Rotate refresh token, get new access token | `refresh_token` cookie |
| POST | `/api/auth/logout` | Revoke current refresh token | `refresh_token` cookie |
| POST | `/api/auth/forgot-password` | Request a password-reset link by email | None |
| POST | `/api/auth/reset-password` | Set a new password using reset token | None (reset token in body) |
| GET | `/api/auth/google` | Initiate Google OAuth 2.0 flow (redirect) | None |
| POST | `/api/auth/google/callback` | Complete Google OAuth 2.0 flow | `oauth_state` cookie |

---

## POST /api/auth/register

Begins the email/password registration process. Creates a new user (or reuses an unverified one) and sends a 6-digit OTP to the supplied email address.

**Re-registration behaviour:** if a user record already exists for the given email but is unverified and has no password or OAuth account, the OTP is deleted and regenerated instead of creating a duplicate record.

**Conflict behaviour:** if the email belongs to a fully verified account (has a password or OAuth account), a `409 Conflict` is returned.

### Request

**Body** (`application/json`):

```typescript
type RegisterUserBody = {
  email: string;          // valid email, trimmed, lowercased
  firstName: string;      // non-empty, trimmed
  lastName: string;       // non-empty, trimmed
}
```

### Response

**Status:** 200 OK

```typescript
type RegisterUserResponse = {
  message: string;  // "Verification code sent to your email"
                    // (or "Verification code resent to your email" when re-registering)
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 409 | Conflict | `"User with this email already exists"` | Email belongs to a verified account with a password or OAuth link |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/verify-email

Validates the OTP code for a given email. On success, marks the user as verified and returns a short-lived `verificationToken` (JWT) required by `/set-password`.

OTP attempts are tracked in Redis. Exceeding `OTP_MAX_ATTEMPTS` (default 5) locks the account for the remainder of the OTP TTL (`OTP_EXPIRES_IN`).

### Request

**Body** (`application/json`):

```typescript
type VerifyEmailBody = {
  email: string;    // valid email, trimmed, lowercased
  otpCode: string;  // exactly 6 characters
}
```

### Response

**Status:** 200 OK

```typescript
type VerifyEmailResponse = {
  message: string;  // "Email verified successfully"
  data: {
    verificationToken: string;  // short-lived JWT (type: "email_verification")
  }
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 404 | Not Found | `"User not found"` | No user with the given email |
| 400 | Bad Request | `"Account is already verified"` | User already verified and has a password or OAuth account |
| 401 | Unauthorized | `"Too many failed attempts. Please request a new verification code"` | OTP lock is active for this user |
| 401 | Unauthorized | `"Invalid verification code"` | OTP code does not match |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/resend-otp

Resends the 6-digit OTP to the given email. Silently succeeds (same response shape) when the email is not found — this prevents user enumeration. Deletes any existing OTP/lock before generating a new one.

### Request

**Body** (`application/json`):

```typescript
type ResendOtpBody = {
  email: string;  // valid email, trimmed, lowercased
}
```

### Response

**Status:** 200 OK

```typescript
type ResendOtpResponse = {
  message: string;  // "Verification code resent to your email"
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 400 | Bad Request | `"Account is already verified"` | User exists, is verified, and has a password or OAuth account |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/set-password

Completes the registration flow. Validates the `verificationToken` from `/verify-email`, checks that passwords match, hashes and stores the password, issues auth tokens, and sends a welcome email.

The `refreshToken` is **not** included in the JSON body — it is written as an `HttpOnly` cookie named `refresh_token` with expiry set to `JWT_REFRESH_EXPIRES_IN`. All existing email-verification tokens for the user are deleted after success.

### Request

**Body** (`application/json`):

```typescript
type SetPasswordBody = {
  verificationToken: string;  // JWT received from /verify-email
  password: string;           // 8–20 chars, ≥1 uppercase, ≥1 digit, ≥1 symbol
  confirmPassword: string;    // must match password
}
```

### Response

**Status:** 200 OK  
**Set-Cookie:** `refresh_token=<jwt>; HttpOnly; Expires=<JWT_REFRESH_EXPIRES_IN>`

```typescript
type SetPasswordResponse = {
  message: string;  // "Password set successfully"
  data: {
    accessToken: string;  // short-lived JWT (type: "access")
  }
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Invalid auth token provided"` | `verificationToken` not found in DB or expired |
| 404 | Not Found | `"User not found"` | Token payload references a non-existent user |
| 400 | Bad Request | `"Account is already verified"` | User is already fully registered |
| 400 | Bad Request | `"Provided passwords does not match"` | `password !== confirmPassword` |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/login

Authenticates a user with email and password. Issues a new access/refresh token pair. The `refreshToken` is set as an `HttpOnly` cookie.

### Request

**Body** (`application/json`):

```typescript
type LoginUserBody = {
  email: string;     // valid email, trimmed, lowercased
  password: string;  // 8–20 chars, ≥1 uppercase, ≥1 digit, ≥1 symbol
}
```

### Response

**Status:** 200 OK  
**Set-Cookie:** `refresh_token=<jwt>; HttpOnly; Expires=<JWT_REFRESH_EXPIRES_IN>`

```typescript
type LoginUserResponse = {
  message: string;  // "User logged in"
  data: {
    accessToken: string;  // short-lived JWT (type: "access")
  }
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Invalid user credentials provided"` | Email not found, user has no `passwordHash`, or password does not match |
| 401 | Unauthorized | `"Account is not verified"` | User exists but `isVerified` is `false` |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/refresh

Rotates the refresh token. Reads the `refresh_token` cookie, validates it against the database, verifies the JWT, and issues a new access/refresh pair. The old refresh token is deleted and expired tokens for the user are cleaned up atomically.

### Request

**Cookie:** `refresh_token=<jwt>`  
No request body.

### Response

**Status:** 200 OK  
**Set-Cookie:** `refresh_token=<new-jwt>; HttpOnly; Expires=<JWT_REFRESH_EXPIRES_IN>`

```typescript
type RefreshUserTokensResponse = {
  message: string;  // "User tokens refreshed"
  data: {
    accessToken: string;  // new short-lived JWT (type: "access")
  }
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Missing auth token"` | `refresh_token` cookie is absent |
| 401 | Unauthorized | `"Invalid auth token provided"` | Token not in DB / expired, JWT verification fails, or user not found |

---

## POST /api/auth/logout

Revokes the active refresh token by deleting it from the database. Clears the `refresh_token` cookie on the response.

### Request

**Cookie:** `refresh_token=<jwt>`  
No request body.

### Response

**Status:** 200 OK  
**Clear-Cookie:** `refresh_token`

```typescript
type LogoutUserResponse = {
  message: string;  // "User logged out"
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Missing auth token"` | `refresh_token` cookie is absent |

---

## POST /api/auth/forgot-password

Initiates the password-reset flow. Generates a `resetPasswordToken` JWT, persists it, and emails the user a link to `{FRONTEND_URL}/reset-password?token=<token>`.

**Enumeration protection:** if the email is not found or the account is not verified the response is identical to a success — only the logger receives an info message.

### Request

**Body** (`application/json`):

```typescript
type ForgotPasswordBody = {
  email: string;  // valid email, trimmed, lowercased
}
```

### Response

**Status:** 200 OK

```typescript
type ForgotPasswordResponse = {
  message: string;  // "If the email exists, a reset link has been sent"
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## POST /api/auth/reset-password

Completes a password reset. Validates the `resetPasswordToken`, checks password match, hashes and saves the new password, and deletes **all** tokens for the user (refresh + reset) atomically via a Prisma transaction.

### Request

**Body** (`application/json`):

```typescript
type ResetPasswordBody = {
  resetPasswordToken: string;  // JWT from the reset-password email link
  password: string;            // 8–20 chars, ≥1 uppercase, ≥1 digit, ≥1 symbol
  confirmPassword: string;     // must match password
}
```

### Response

**Status:** 200 OK

```typescript
type ResetPasswordResponse = {
  message: string;  // "Password reset"
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Invalid auth token provided"` | Token not in DB / expired, JWT verification fails, or wrong JWT type |
| 404 | Not Found | `"User not found"` | Token payload references a non-existent user |
| 400 | Bad Request | `"Provided passwords does not match"` | `password !== confirmPassword` |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## GET /api/auth/google

**Registered by `@fastify/oauth2` via `src/plugins/googleOAuth.ts`** — not part of `auth.route.ts`.

Redirects the browser to Google's OAuth 2.0 authorization endpoint. Generates a CSRF state nonce (64 hex characters), base64-encodes it together with any query parameters forwarded from the client, and stores it in an `oauth_state` cookie.

**Redirect URI sent to Google:** `{FRONTEND_URL}/auth/login/google`  
**Scopes requested:** `email`, `profile`, `openid`

### Request

No body. Accepts optional query parameters which are embedded in the state and forwarded back via callback.

### Response

**Status:** 302 Found  
**Set-Cookie:** `oauth_state=<base64-state>`  
**Location:** Google OAuth authorization URL

---

## POST /api/auth/google/callback

Exchanges the Google authorization code for tokens, fetches the user's Google profile, and either logs in an existing user or creates a new account. A welcome email is sent only for brand-new users.

**Account-linking behaviour (`OAuthService.handleCallback`):**

1. **Existing OAuth account** — look up by `(provider, providerId)`, authenticate immediately.
2. **Email already exists, no OAuth link** — link the OAuth account to the existing user, authenticate.
3. **New email** — create a new user (with `isVerified: true`) and an OAuth account record, authenticate.
4. **Race condition (duplicate key `P2002`)** — handled gracefully; falls back to re-fetching the user by email.

The `oauth_state` cookie is validated against the `state` body field before any Google API call (CSRF protection). The cookie is cleared on success.

### Request

**Cookie:** `oauth_state=<base64-state>` (set by `/api/auth/google`)

**Body** (`application/json`):

```typescript
type GoogleCallbackBody = {
  code: string;   // authorization code from Google
  state: string;  // opaque state value (must match oauth_state cookie)
}
```

### Response

**Status:** 200 OK  
**Set-Cookie:** `refresh_token=<jwt>; HttpOnly; Expires=<JWT_REFRESH_EXPIRES_IN>`  
**Clear-Cookie:** `oauth_state`

```typescript
type GoogleCallbackResponse = {
  message: string;  // "User logged in with Google"
  data: {
    accessToken: string;  // short-lived JWT (type: "access")
  }
}
```

### Errors

| Status | Code | Message | Trigger |
|--------|------|---------|---------|
| 401 | Unauthorized | `"Invalid OAuth state provided"` | `oauth_state` cookie missing or does not match `state` body field |
| 404 | Not Found | `"User not found"` | OAuth account exists in DB but linked user was deleted |
| 500 | Internal Server Error | Axios error | Google token or userinfo API call fails |
| 400 | Bad Request | Zod validation message | Body fails schema validation |

---

## Error Responses

All errors are produced by `@fastify/error` factories and serialized by the global Fastify error handler (`src/plugins/error.ts`).

**Standard error shape:**

```typescript
type ErrorResponse = {
  statusCode: number;
  error: string;
  message: string;
}
```

**Example:**

```json
{
  "statusCode": 401,
  "error": "Unauthorized",
  "message": "Invalid auth token provided"
}
```

**Complete error table for the auth module:**

| Status | Message | Endpoint(s) |
|--------|---------|-------------|
| 400 | `"Account is already verified"` | `/register`, `/resend-otp`, `/set-password` |
| 400 | `"Provided passwords does not match"` | `/set-password`, `/reset-password` |
| 400 | Zod validation messages | All endpoints with a body |
| 401 | `"Missing auth token"` | `/refresh`, `/logout` |
| 401 | `"Invalid auth token provided"` | `/set-password`, `/refresh`, `/reset-password` |
| 401 | `"Invalid user credentials provided"` | `/login` |
| 401 | `"Account is not verified"` | `/login` |
| 401 | `"Invalid verification code"` | `/verify-email` |
| 401 | `"Too many failed attempts. Please request a new verification code"` | `/verify-email` |
| 401 | `"Invalid OAuth state provided"` | `/google/callback` |
| 404 | `"User not found"` | `/verify-email`, `/set-password`, `/reset-password`, `/google/callback` |
| 409 | `"User with this email already exists"` | `/register` |

---

## Architecture

### Registration Flow

```
Client
  │
  ├─POST /register ────► AuthHandler.registerUser
  │                           │
  │                           ├─ userRepository.findUserForRegister(email)
  │                           ├─ userRepository.createUser(...)        [if new]
  │                           ├─ otpService.deleteOtp(userId)
  │                           ├─ otpService.generateAndStoreOtp(userId) → Redis
  │                           └─ emailService.sendOtpEmail(...)
  │
  ├─POST /verify-email ─► AuthHandler.verifyEmail
  │                           │
  │                           ├─ userRepository.findUserByEmail(email)
  │                           ├─ otpService.verifyOtp(userId, otpCode) → Redis
  │                           ├─ userRepository.verifyUser(userId)
  │                           ├─ tokenService.generateEmailVerificationToken(...)
  │                           └─ tokenRepository.createEmailVerificationToken(...)
  │
  └─POST /set-password ─► AuthHandler.setPassword
                              │
                              ├─ tokenRepository.findValidToken(verificationToken)
                              ├─ tokenService.verifyToken(verificationToken)
                              ├─ userRepository.findUserById(...)
                              ├─ hashing.hashPassword(password)
                              ├─ userRepository.setPassword(userId, hash)
                              ├─ tokenRepository.deleteEmailVerificationTokensByUser(userId)
                              ├─ emailService.sendWelcomeEmail(...)
                              ├─ tokenService.generateAuthTokens({ userInfo })
                              └─ tokenRepository.createRefreshToken(...)
                                    └─ Set-Cookie: refresh_token
```

### Login / Token Lifecycle

```
Client
  │
  ├─POST /login ────────► AuthHandler.loginUser
  │                           │
  │                           ├─ userRepository.findUserByEmail(email)
  │                           ├─ hashing.comparePassword(password, hash)
  │                           ├─ tokenService.generateAuthTokens({ userInfo })
  │                           └─ tokenRepository.createRefreshToken(...)
  │                                 └─ Set-Cookie: refresh_token
  │
  ├─POST /refresh ──────► AuthHandler.refreshUserTokens
  │                           │
  │                           ├─ cookies["refresh_token"]
  │                           ├─ tokenRepository.findValidToken(refreshToken)
  │                           ├─ tokenService.verifyToken(refreshToken, Refresh)
  │                           ├─ userRepository.findUserById(...)
  │                           ├─ tokenService.generateAuthTokens({ userInfo })
  │                           └─ tokenRepository.rotateRefreshToken(...)  [atomic swap]
  │                                 └─ Set-Cookie: refresh_token (new)
  │
  └─POST /logout ───────► AuthHandler.logoutUser
                              │
                              ├─ cookies["refresh_token"]
                              ├─ tokenRepository.deleteByToken(refreshToken)
                              └─ Clear-Cookie: refresh_token
```

### Google OAuth Flow

```
Client                  Server                          Google
  │                        │                               │
  ├─GET /api/auth/google──►│ (googleOAuth plugin)          │
  │                        ├─ generateOAuthState()         │
  │                        ├─ Set-Cookie: oauth_state      │
  │◄──── 302 redirect ─────┤──────────────────────────────►│
  │                                                        │
  │◄──── redirect to {FRONTEND_URL}/auth/login/google?code=...&state=...
  │
  ├─POST /api/auth/google/callback (code, state)
  │                        │
  │                        ├─ parseOAuthStateQuery(state, cookies)  [CSRF check]
  │                        ├─ axios.POST GOOGLE_TOKEN_URL           [exchange code]
  │                        ├─ axios.GET  GOOGLE_USERINFO_URL        [fetch profile]
  │                        ├─ oauthService.handleCallback(...)
  │                        │     ├─ oauthAccountRepository.findByProviderAccount(...)
  │                        │     ├─ userRepository.findUserByEmail(...)  [if needed]
  │                        │     └─ userRepository.createOAuthUser(...)  [if new]
  │                        ├─ tokenRepository.createRefreshToken(...)
  │                        ├─ emailService.sendWelcomeEmail(...)    [new users only]
  │                        └─ Clear-Cookie: oauth_state
  │                           Set-Cookie: refresh_token
  │◄──── 200 { accessToken }
```

### Layer Responsibilities

| Layer | File | Responsibility |
|-------|------|----------------|
| Route | `auth.route.ts` | Registers Fastify routes with Zod schemas for request validation and Swagger docs |
| Handler | `auth.handler.ts` | Thin adapter — extracts `request.body` / `request.cookies`, delegates to service, sets/clears cookies |
| Service | `auth.service.ts` | All business logic: OTP lifecycle, token management, password hashing, account linking, email dispatch |
| Module entry | `index.ts` | Exports `autoPrefix = "/api/auth"` and resolves `authHandler` from the DI container |

---

## Validation Schemas

Defined in `src/lib/validation/auth/auth.schema.ts`.

### Shared primitives (`src/lib/validation/shared.schema.ts`)

```typescript
const emailSchema = z.email().trim().toLowerCase();

const passwordSchema = z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters long")
    .max(20, "Password must be at most 20 characters long")
    .regex(/[A-Z]/, "Password must contain at least 1 uppercase letter")
    .regex(/[0-9]/, "Password must contain at least 1 number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least 1 symbol");
```

### Auth schemas

```typescript
// POST /register
const registerUserBodySchema = z.object({
    email: emailSchema,
    firstName: z.string().trim().min(1),
    lastName: z.string().trim().min(1),
});

const registerUserResponseSchema = z.object({
    message: z.string(),
});

// POST /verify-email
const verifyEmailBodySchema = z.object({
    email: emailSchema,
    otpCode: z.string().length(6),
});

const verifyEmailResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        verificationToken: z.string(),
    }),
});

// POST /resend-otp
const resendOtpBodySchema = z.object({
    email: emailSchema,
});

const resendOtpResponseSchema = z.object({
    message: z.string(),
});

// POST /set-password
const setPasswordBodySchema = z.object({
    verificationToken: z.string(),
    password: passwordSchema,
    confirmPassword: passwordSchema,
});

const setPasswordResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

// POST /login
const loginUserBodySchema = z.object({
    email: emailSchema,
    password: passwordSchema,
});

const loginUserResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

// POST /refresh
const refreshUserTokensResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});

// POST /logout
const logoutUserResponseSchema = z.object({
    message: z.string(),
});

// POST /forgot-password
const forgotPasswordBodySchema = z.object({
    email: emailSchema,
});

const forgotPasswordResponseSchema = z.object({
    message: z.string(),
});

// POST /reset-password
const resetPasswordBodySchema = z.object({
    resetPasswordToken: z.string(),
    password: passwordSchema,
    confirmPassword: passwordSchema,
});

const resetPasswordResponseSchema = z.object({
    message: z.string(),
});

// GET /google  (query schema — currently no required params)
const googleRedirectQuerySchema = z.object({});

// POST /google/callback
const googleCallbackBodySchema = z.object({
    code: z.string(),
    state: z.string(),
});

const googleCallbackResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        accessToken: z.string(),
    }),
});
```

---

## Repository Methods

### `UserRepository` (`src/database/repositories/user/user.repository.ts`)

| Method | Signature | Description |
|--------|-----------|-------------|
| `findUserById` | `(id: string) => Promise<UserSelect \| null>` | Fetch full user by PK |
| `findUserByEmail` | `(email: string) => Promise<UserSelect \| null>` | Fetch full user by unique email |
| `findUserForRegister` | `(email: string) => Promise<UserRegisterSelect \| null>` | Minimal select for duplicate check during registration |
| `createUser` | `({ email, firstName, lastName }) => Promise<UserSelect>` | Create an unverified user |
| `createOAuthUser` | `({ email, firstName, lastName, provider, providerId }) => Promise<UserSelect>` | Create a verified user with an linked OAuth account in one transaction |
| `verifyUser` | `(userId: string) => Promise<void>` | Set `isVerified = true` |
| `setPassword` | `(userId: string, passwordHash: string) => Promise<void>` | Write password hash for the first time |
| `resetPassword` | `(userId: string, passwordHash: string) => Promise<void>` | Update password hash and delete all tokens for the user (atomic transaction) |
| `updatePaymentPlan` | `(userId: string, plan: PaymentPlanEnum) => Promise<void>` | Update billing plan |

**Select shapes:**

```typescript
// UserSelect — used by most auth operations
{
  id, email, firstName, lastName,
  passwordHash, isVerified, platformRole, paymentPlan,
  oauthAccounts: [{ id }]
}

// UserRegisterSelect — used only by findUserForRegister
{
  id, isVerified, passwordHash,
  oauthAccounts: [{ id }]
}
```

### `TokenRepository` (`src/database/repositories/token/token.repository.ts`)

| Method | Signature | Description |
|--------|-----------|-------------|
| `findValidToken` | `(token: string) => Promise<TokenSelect \| null>` | Find a token that exists and has not yet expired (`expiresAt >= now`) |
| `createRefreshToken` | `(userId, { token, expiresAt }) => Promise<void>` | Delete expired refresh tokens for the user, then insert new one (atomic) |
| `rotateRefreshToken` | `(userId, oldToken, { token, expiresAt }) => Promise<void>` | Delete old token + expired tokens, insert new one (atomic) |
| `createResetPasswordToken` | `(userId, { token, expiresAt }) => Promise<void>` | Delete expired reset-password tokens for the user, then insert new one (atomic) |
| `createEmailVerificationToken` | `(userId, { token, expiresAt }) => Promise<void>` | Delete all existing email-verification tokens for the user, then insert new one (atomic) |
| `deleteEmailVerificationTokensByUser` | `(userId: string) => Promise<void>` | Delete all email-verification tokens for a user |
| `deleteByToken` | `(token: string) => Promise<void>` | Delete a token by its raw value (used for logout) |

### `OAuthAccountRepository` (`src/database/repositories/oauth-account/oauth-account.repository.ts`)

| Method | Signature | Description |
|--------|-----------|-------------|
| `findByProviderAccount` | `(provider: string, providerId: string) => Promise<{ userId: string } \| null>` | Look up an OAuth account by `(provider, providerId)` composite unique key |
| `linkAccount` | `(userId: string, provider: string, providerId: string) => Promise<void>` | Create an OAuth account record linking an existing user to a provider |

---

## Dependencies

The `AuthService` and `AuthHandler` are registered in the Awilix DI container via `addDIResolverName`. Parameter names in `createAuthService` / `createAuthHandler` map directly to cradle keys.

### `createAuthService` dependencies

| Cradle Key | Type | Purpose |
|------------|------|---------|
| `config` | `EnvConfig` | JWT expiry env vars (`JWT_REFRESH_EXPIRES_IN`, etc.), `FRONTEND_URL`, Google credentials |
| `userRepository` | `UserRepository` | User CRUD |
| `tokenService` | `TokenService` | JWT generation and verification |
| `tokenRepository` | `TokenRepository` | Token persistence and rotation |
| `otpService` | `OtpService` | OTP generation, verification, and locking via Redis |
| `oauthService` | `OAuthService` | Google OAuth account-linking logic |
| `emailService` | `EmailService` | Sends OTP, welcome, and reset-password emails |
| `log` | `FastifyBaseLogger` | Silent info logging for enumeration-safe paths |

### `createAuthHandler` dependencies

| Cradle Key | Type | Purpose |
|------------|------|---------|
| `config` | `EnvConfig` | Reads `JWT_REFRESH_EXPIRES_IN` to compute cookie expiry |
| `authService` | `AuthService` | Delegates all logic |

### Supporting services

| Service | File | Dependencies |
|---------|------|-------------|
| `TokenService` | `src/lib/auth/token.service.ts` | `config`, `jwt` (@fastify/jwt instance) |
| `OtpService` | `src/lib/auth/otp.service.ts` | `config` (`OTP_EXPIRES_IN`, `OTP_MAX_ATTEMPTS`), `redis` (ioredis) |
| `OAuthService` | `src/lib/auth/oauth.service.ts` | `userRepository`, `oauthAccountRepository`, `tokenService` |

---

## JWT Token Types

All JWTs are signed with `APPLICATION_SECRET` using `@fastify/jwt`. The `type` field discriminates usage.

| `JwtType` | Value | Payload fields | Expiry env var | Used by |
|-----------|-------|----------------|----------------|---------|
| `Access` | `"access"` | `{ type, userInfo: UserInfo }` | `JWT_ACCESS_EXPIRES_IN` | Bearer header for protected routes |
| `Refresh` | `"refresh"` | `{ type, userInfo: UserInfo }` | `JWT_REFRESH_EXPIRES_IN` | `refresh_token` cookie; persisted in DB |
| `EmailVerification` | `"email_verification"` | `{ type, userId }` | `JWT_EMAIL_VERIFICATION_EXPIRES_IN` | Body of `/set-password`; persisted in DB |
| `ResetPassword` | `"reset_password"` | `{ type, userId }` | `JWT_RESET_PASSWORD_EXPIRES_IN` | Body of `/reset-password`; persisted in DB |

`UserInfo` embedded in access/refresh tokens:

```typescript
type UserInfo = {
  id: string;
  isVerified: boolean;
  platformRole: PlatformRoleEnum;  // Prisma enum
  paymentPlan: PaymentPlanEnum;    // Prisma enum
}
```

---

## OTP Behaviour

OTPs are 6-digit integers (`100000`–`999999`) stored as JSON in Redis.

| Redis key | Pattern | TTL |
|-----------|---------|-----|
| Active OTP | `otp:<userId>` | `OTP_EXPIRES_IN` (env) |
| Lock | `otp:locked:<userId>` | `OTP_EXPIRES_IN` (remaining TTL) |

- Each failed attempt increments a counter stored alongside the code in Redis.
- After `OTP_MAX_ATTEMPTS` (default `5`) failures the OTP key is deleted and a lock key is written for the remaining TTL.
- A successful verification deletes both keys.
- `/register` and `/resend-otp` always call `deleteOtp` before generating a new code, which also clears any lock.

---

## Authentication Guard

The Fastify `authenticate` prehandler (registered in `src/plugins/jwt.ts`) is used by **other modules** to protect routes. Auth module routes themselves are all public.

The guard requires **both**:

1. `refresh_token` cookie — validated against the `token` table (must exist and not be expired).
2. `Authorization: Bearer <accessToken>` header — verified as a `type: "access"` JWT.

On success, `request.userInfo` is populated with `UserInfo` fetched fresh from the database.

---

## Usage Examples

### Complete email/password registration

```bash
# 1. Register — sends OTP to email
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "firstName": "Jane",
    "lastName": "Doe"
  }'
# {"message":"Verification code sent to your email"}

# 2. Verify OTP (code received by email)
curl -X POST http://localhost:3000/api/auth/verify-email \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "otpCode": "482931"
  }'
# {"message":"Email verified successfully","data":{"verificationToken":"<jwt>"}}

# 3. Set password — sets refresh_token cookie, returns accessToken
curl -X POST http://localhost:3000/api/auth/set-password \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "verificationToken": "<verificationToken from step 2>",
    "password": "MyP@ss1",
    "confirmPassword": "MyP@ss1"
  }'
# {"message":"Password set successfully","data":{"accessToken":"<jwt>"}}
```

### Login

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{
    "email": "user@example.com",
    "password": "MyP@ss1"
  }'
# {"message":"User logged in","data":{"accessToken":"<jwt>"}}
```

### Refresh tokens

```bash
curl -X POST http://localhost:3000/api/auth/refresh \
  -b cookies.txt \
  -c cookies.txt
# {"message":"User tokens refreshed","data":{"accessToken":"<new-jwt>"}}
```

### Logout

```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -b cookies.txt
# {"message":"User logged out"}
```

### Resend OTP

```bash
curl -X POST http://localhost:3000/api/auth/resend-otp \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
# {"message":"Verification code resent to your email"}
```

### Forgot password

```bash
curl -X POST http://localhost:3000/api/auth/forgot-password \
  -H "Content-Type: application/json" \
  -d '{"email": "user@example.com"}'
# {"message":"If the email exists, a reset link has been sent"}
```

### Reset password

```bash
# Token arrives via email as a URL query param: ?token=<resetPasswordToken>
curl -X POST http://localhost:3000/api/auth/reset-password \
  -H "Content-Type: application/json" \
  -d '{
    "resetPasswordToken": "<token from email link>",
    "password": "NewP@ss2",
    "confirmPassword": "NewP@ss2"
  }'
# {"message":"Password reset"}
```

### Google OAuth (browser-driven)

```bash
# Step 1 — redirect user's browser to:
#   GET http://localhost:3000/api/auth/google
# The browser follows the 302 to Google, authenticates, then Google redirects to:
#   {FRONTEND_URL}/auth/login/google?code=<code>&state=<state>

# Step 2 — frontend posts code + state back:
curl -X POST http://localhost:3000/api/auth/google/callback \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -c cookies.txt \
  -d '{
    "code": "<authorization_code from Google>",
    "state": "<state from redirect>"
  }'
# {"message":"User logged in with Google","data":{"accessToken":"<jwt>"}}
```
