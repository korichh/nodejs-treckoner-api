# Billing Module

Handles all subscription and payment logic for the application, including Stripe checkout sessions, customer portal sessions, subscription status retrieval, plan changes, and incoming Stripe webhook events. Integrates with Stripe's API directly and persists subscription state to PostgreSQL via Prisma. Sends transactional emails for key lifecycle events (subscription started, trial ending, payment failed, subscription cancelled).

## Base Path

```
/api/billing
```

## Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| `POST` | `/api/billing/checkout` | Create a Stripe checkout session to start a new subscription | JWT + verified account |
| `POST` | `/api/billing/portal` | Create a Stripe customer portal session for self-service subscription management | JWT + verified account |
| `GET` | `/api/billing/subscription` | Retrieve the authenticated user's current subscription details | JWT + verified account |
| `POST` | `/api/billing/change-plan` | Immediately upgrade or downgrade the active subscription plan | JWT + verified account |
| `POST` | `/api/billing/webhook` | Receive and process Stripe webhook events | None (signature-verified) |

---

## POST /api/billing/checkout

Creates a Stripe Checkout session for a new subscription. If the user has no Stripe customer record yet, a new Stripe customer is created and saved first. New customers who have never had a subscription receive a 7-day free trial. Returns the Stripe-hosted checkout URL to redirect the user to.

**Throws** if the user already has an active `stripeSubscriptionId` (the subscription must be managed via the portal instead).

### Authentication

`preHandler: [fastify.authenticate, fastify.checkAccess]`

- `authenticate`: Validates the JWT access token from the `Authorization` header and populates `request.userInfo`.
- `checkAccess`: Ensures `userInfo.isVerified === true`; throws `403` if the account is unverified.

### Request

**Body** (`application/json`):

```typescript
type CreateCheckoutSessionBody = {
  plan: "Premium" | "Business";    // Target subscription plan (Free is not purchasable)
  interval: "monthly" | "yearly";  // Billing interval
  successUrl: string;              // Valid URL — Stripe redirects here on success
  cancelUrl: string;               // Valid URL — Stripe redirects here on cancel
};
```

### Response

**Status:** `200 OK`

```typescript
type CreateCheckoutSessionResponse = {
  message: "Checkout session created";
  data: {
    url: string;  // Stripe-hosted checkout URL; redirect the user to this
  };
};
```

### Business Logic Details

1. Look up the user's `Subscription` record by `userId`.
2. If `subscription.stripeSubscriptionId` is already set → throw `400 Bad Request`.
3. If `subscription.stripeCustomerId` is not set → call `stripe.customers.create({ email })` and save the new customer ID via `subscriptionRepository.saveStripeCustomer`.
4. Resolve the Stripe `priceId` from `plan` + `interval` using environment variables.
5. Call `stripe.checkout.sessions.create` with `mode: "subscription"`.
6. If the user has never had a subscription record before → `trial_period_days: 7` is added to `subscription_data`.
7. Subscription metadata includes `{ userId, plan }` — used later by the webhook to link the Stripe subscription back to the internal user.
8. If the session URL is missing → throw `400 Bad Request`.

### Errors

| Status | Error | Condition |
|--------|-------|-----------|
| `400` | `You already have an active subscription. Manage it via the billing portal` | `subscription.stripeSubscriptionId` is already set |
| `400` | `Unable to create checkout session` | Stripe returned a session without a URL |
| `401` | `Missing auth header` / `Missing auth token` / `Invalid auth token provided` | JWT missing or invalid |
| `403` | `Account is not verified` | `userInfo.isVerified` is `false` |

---

## POST /api/billing/portal

Creates a Stripe Billing Portal session for the authenticated user. The portal allows the user to manage their payment method, view invoices, and cancel their subscription — all without any custom UI. Requires that a Stripe customer already exists for the user.

### Authentication

`preHandler: [fastify.authenticate, fastify.checkAccess]`

Same as `/checkout`.

### Request

**Body** (`application/json`):

```typescript
type CreatePortalSessionBody = {
  returnUrl: string;  // Valid URL — user is sent back here after leaving the portal
};
```

### Response

**Status:** `200 OK`

```typescript
type CreatePortalSessionResponse = {
  message: "Portal session created";
  data: {
    url: string;  // Stripe-hosted billing portal URL; redirect the user to this
  };
};
```

### Business Logic Details

1. Look up the user's `Subscription` record by `userId`.
2. If `subscription.stripeCustomerId` is not set → throw `404 Not Found`.
3. Call `stripe.billingPortal.sessions.create({ customer: stripeCustomerId, return_url: returnUrl })`.
4. Return the session URL.

### Errors

| Status | Error | Condition |
|--------|-------|-----------|
| `404` | `Subscription not found` | User has no Stripe customer ID on record |
| `401` | `Missing auth header` / `Missing auth token` / `Invalid auth token provided` | JWT missing or invalid |
| `403` | `Account is not verified` | `userInfo.isVerified` is `false` |

---

## GET /api/billing/subscription

Returns the current subscription status for the authenticated user. Combines data from the JWT-embedded `userInfo` (for `plan`) and the `Subscription` database record (for Stripe-specific status fields).

### Authentication

`preHandler: [fastify.authenticate, fastify.checkAccess]`

Same as `/checkout`.

### Request

No body or query parameters.

### Response

**Status:** `200 OK`

```typescript
type GetSubscriptionResponse = {
  message: "Subscription retrieved";
  data: {
    plan: "Free" | "Premium" | "Business";  // From userInfo.paymentPlan (JWT)
    stripeStatus: string | null;            // Stripe subscription status or null if no subscription
    currentPeriodEnd: string | null;        // ISO 8601 datetime; end of current billing period, or null
    cancelAtPeriodEnd: boolean;             // true if the subscription is scheduled to cancel
    isTrial: boolean;                       // true if stripeStatus === "trialing"
  };
};
```

**Possible `stripeStatus` values** (as defined by Stripe):

| Value | Meaning |
|-------|---------|
| `"active"` | Subscription is current and paid |
| `"trialing"` | Subscription is in the free trial period |
| `"past_due"` | Latest payment failed; Stripe is retrying |
| `"canceled"` | Subscription has been cancelled (terminal state) |
| `"unpaid"` | Payment failed and retries exhausted |
| `"incomplete"` | Initial payment not yet confirmed |
| `"incomplete_expired"` | Initial payment window expired |
| `null` | No subscription record or subscription data has been cleared |

### Errors

| Status | Error | Condition |
|--------|-------|-----------|
| `401` | `Missing auth header` / `Missing auth token` / `Invalid auth token provided` | JWT missing or invalid |
| `403` | `Account is not verified` | `userInfo.isVerified` is `false` |

---

## POST /api/billing/change-plan

Immediately changes the plan or billing interval of an existing active Stripe subscription. Uses Stripe's `proration_behavior: "always_invoice"` — the user is invoiced immediately for any difference. The actual plan change in the database happens asynchronously via the `customer.subscription.updated` webhook event.

**Throws** if the user has no active subscription, or if the requested `plan`+`interval` maps to the same Stripe price ID as the current subscription item.

### Authentication

`preHandler: [fastify.authenticate, fastify.checkAccess]`

Same as `/checkout`.

### Request

**Body** (`application/json`):

```typescript
type ChangePlanBody = {
  plan: "Premium" | "Business";    // Target plan
  interval: "monthly" | "yearly";  // Target billing interval
};
```

### Response

**Status:** `200 OK`

```typescript
type ChangePlanResponse = {
  message: "Subscription plan updated";
};
```

### Business Logic Details

1. Look up the user's `Subscription` record by `userId`.
2. If `subscription.stripeSubscriptionId` is not set → throw `400 Bad Request`.
3. Retrieve the live Stripe subscription via `stripe.subscriptions.retrieve`.
4. Resolve the new `priceId` from `plan` + `interval`.
5. If the first subscription item's current `price.id` equals the new `priceId` → throw `400 Bad Request` (already on that plan).
6. Call `stripe.subscriptions.update` with the new price and `proration_behavior: "always_invoice"`.
7. The database is updated asynchronously when Stripe fires `customer.subscription.updated`.

### Errors

| Status | Error | Condition |
|--------|-------|-----------|
| `400` | `No active subscription found` | `subscription.stripeSubscriptionId` is not set |
| `400` | `You already have an active subscription. Manage it via the billing portal` | Requested plan+interval maps to the same price as the current subscription |
| `401` | `Missing auth header` / `Missing auth token` / `Invalid auth token provided` | JWT missing or invalid |
| `403` | `Account is not verified` | `userInfo.isVerified` is `false` |

---

## POST /api/billing/webhook

Receives incoming Stripe webhook events. This endpoint is registered in its own Fastify sub-instance with a custom `application/json` content-type parser that reads the raw body as a `Buffer` — required so that Stripe's signature verification against the raw bytes is not broken by any JSON parsing step.

**No authentication is required.** Security is enforced exclusively via Stripe signature verification using the `stripe-signature` header and `STRIPE_WEBHOOK_SECRET`.

### Request

**Headers:**

| Header | Value |
|--------|-------|
| `stripe-signature` | Stripe-generated HMAC signature of the raw body |
| `Content-Type` | `application/json` |

**Body:** Raw JSON bytes (delivered by Stripe).

### Response

**Status:** `200 OK`

```typescript
type WebhookResponse = {
  message: "Webhook processed";
};
```

### Handled Event Types

#### `checkout.session.completed`

Fired when a user completes a Stripe Checkout session.

1. Extract `stripeSubscriptionId` and `stripeCustomerId` from the session object.
2. Retrieve the full `Stripe.Subscription` object.
3. Parse `stripeSubscription.metadata` with `subscriptionMetadataSchema` to extract `{ userId, plan }`.
4. Call `subscriptionRepository.upsertByUserId` to create or update the subscription record with `stripeCustomerId`, `stripeSubscriptionId`, `stripeStatus`, `currentPeriodEnd`, and `cancelAtPeriodEnd`.
5. Call `userRepository.updatePaymentPlan(userId, plan)` to set the user's plan.
6. Send `sendSubscriptionStartedEmail` (with `isTrial: true` if `stripeStatus === "trialing"`).

#### `customer.subscription.updated`

Fired whenever a subscription is modified (plan change, cancellation scheduled, trial converted, etc.).

1. Extract the updated `Stripe.Subscription` object.
2. Determine the plan from the current price ID using `getPlanFromPriceId`.
3. Find the internal subscription record by `stripeSubscriptionId`.
4. Call `subscriptionRepository.upsertByUserId` with updated status fields.
5. If the subscription `status` is `"active"` or `"trialing"` and a plan was resolved → call `userRepository.updatePaymentPlan`.
6. If `cancelAtPeriodEnd` transitioned from `false` to `true` → send `sendSubscriptionCancelledEmail`.

#### `customer.subscription.deleted`

Fired when a subscription is fully deleted/expired in Stripe.

1. Find the internal subscription record by `stripeSubscriptionId`.
2. Call `subscriptionRepository.clearSubscription` to null out `stripeSubscriptionId`, `stripeStatus`, and `currentPeriodEnd`.
3. Call `userRepository.updatePaymentPlan(userId, PaymentPlanEnum.Free)` to downgrade the user.

#### `invoice.payment_succeeded`

Fired each time an invoice is paid (including renewals).

1. Extract `stripeSubscriptionId` from `invoice.parent.subscription_details.subscription`.
2. Retrieve the live Stripe subscription and the internal subscription record.
3. Call `subscriptionRepository.upsertByUserId` with the refreshed `stripeStatus` and `currentPeriodEnd`.

#### `invoice.payment_failed`

Fired when Stripe is unable to collect payment for an invoice.

1. Extract `stripeSubscriptionId` from the invoice.
2. Find the internal subscription record.
3. Call `subscriptionRepository.upsertByUserId` with `stripeStatus: "past_due"` (current period end and `cancelAtPeriodEnd` are preserved from the existing record).
4. Send `sendPaymentFailedEmail` to the user.

#### `customer.subscription.trial_will_end`

Fired approximately 3 days before a trial ends (configurable in the Stripe dashboard).

1. Find the internal subscription record by `stripeSubscriptionId`.
2. Send `sendTrialEndingEmail` to the user.

#### `customer.deleted`

Fired when a Stripe customer object is deleted.

1. Find the internal subscription record by `stripeCustomerId`.
2. Call `subscriptionRepository.clearCustomer` to null out all Stripe fields (`stripeCustomerId`, `stripeSubscriptionId`, `stripeStatus`, `currentPeriodEnd`) and reset `cancelAtPeriodEnd` to `false`.
3. Call `userRepository.updatePaymentPlan(userId, PaymentPlanEnum.Free)` to downgrade the user.

### Errors

| Status | Error | Condition |
|--------|-------|-----------|
| `400` | `Invalid webhook signature` | `stripe-signature` header does not match `STRIPE_WEBHOOK_SECRET`, or the body has been modified |

---

## Error Responses

All errors follow the standard Fastify error format:

```typescript
type ErrorResponse = {
  statusCode: number;
  error: string;   // HTTP status text (e.g., "Bad Request")
  message: string; // Human-readable description
};
```

### Complete Error Table

| Status | Message | Endpoint(s) |
|--------|---------|-------------|
| `400` | `You already have an active subscription. Manage it via the billing portal` | `POST /checkout`, `POST /change-plan` |
| `400` | `Unable to create checkout session` | `POST /checkout` |
| `400` | `No active subscription found` | `POST /change-plan` |
| `400` | `Invalid webhook signature` | `POST /webhook` |
| `401` | `Missing auth header` | All authenticated endpoints |
| `401` | `Missing auth token` | All authenticated endpoints |
| `401` | `Invalid auth token provided` | All authenticated endpoints |
| `403` | `Account is not verified` | All authenticated endpoints |
| `404` | `Subscription not found` | `POST /portal` |

---

## Architecture

```
HTTP Request
     │
     ▼
┌─────────────────────────────────────────────┐
│              Fastify Route Layer             │
│  billing.route.ts                           │
│  - Zod schema validation (body/response)    │
│  - preHandler: authenticate, checkAccess    │
└─────────────────┬───────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────┐
│           BillingHandler                    │
│  billing.handler.ts                         │
│  - Extracts request.userInfo & body         │
│  - Delegates to BillingService              │
│    or StripeService (webhook only)          │
│  - Sends reply                              │
└────────────┬──────────────┬────────────────┘
             │              │
             ▼              ▼
┌─────────────────┐  ┌──────────────────────┐
│ BillingService  │  │   StripeService       │
│ billing.        │  │   stripe.service.ts   │
│ service.ts      │  │                       │
│                 │  │ - Verifies Stripe     │
│ - Checkout      │  │   webhook signature   │
│   session       │  │ - Routes events to    │
│ - Portal        │  │   handlers            │
│   session       │  │ - Updates DB          │
│ - Get           │  │ - Sends emails        │
│   subscription  │  └──────────┬───────────┘
│ - Change plan   │             │
└────────┬────────┘             │
         │                      │
         ▼                      ▼
┌─────────────────────────────────────────────┐
│         Stripe SDK (stripe npm package)     │
│  stripe.checkout.sessions.create            │
│  stripe.billingPortal.sessions.create       │
│  stripe.subscriptions.retrieve / update     │
│  stripe.customers.create                    │
│  stripe.webhooks.constructEvent             │
└─────────────────────────────────────────────┘
         │                      │
         ▼                      ▼
┌─────────────────────────────────────────────┐
│       Repository Layer (Prisma ORM)         │
│  SubscriptionRepository                     │
│  UserRepository                             │
└─────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────┐
│          PostgreSQL Database                │
│  subscriptions table                        │
│  users table (paymentPlan field)            │
└─────────────────────────────────────────────┘
         │
         ▼ (on webhook events)
┌─────────────────────────────────────────────┐
│         EmailService (nodemailer/Gmail)     │
│  sendSubscriptionStartedEmail               │
│  sendTrialEndingEmail                       │
│  sendPaymentFailedEmail                     │
│  sendSubscriptionCancelledEmail             │
└─────────────────────────────────────────────┘
```

### Files

| File | Responsibility |
|------|---------------|
| `index.ts` | Module entry point; sets `autoPrefix = "/api/billing"`, resolves `billingHandler` from DI container, wires routes |
| `billing.route.ts` | Defines all 5 routes with Zod schemas and preHandler middleware; registers webhook sub-instance with raw body parser |
| `billing.handler.ts` | Thin handler layer; extracts `request.userInfo` and `request.body`, delegates to `billingService` or `stripeService` |
| `billing.service.ts` | Business logic for checkout, portal, subscription retrieval, and plan changes; interacts with Stripe API and repositories |
| `stripe.service.ts` | Stripe webhook processing; verifies signature, dispatches events, updates database, sends lifecycle emails |

---

## Validation Schemas

Defined in `/src/lib/validation/billing/billing.schema.ts`:

```typescript
import { z } from "zod";
import { UPGRADABLE_PLANS } from "@/lib/plan/plan.js";
import { BillingInterval } from "@/lib/domain/billing/billing.types.js";

// UPGRADABLE_PLANS = ["Premium", "Business"]
// BillingInterval  = ["monthly", "yearly"]

export const createCheckoutSessionBodySchema = z.object({
    plan: z.enum(UPGRADABLE_PLANS),          // "Premium" | "Business"
    interval: z.enum(BillingInterval),       // "monthly" | "yearly"
    successUrl: z.url(),
    cancelUrl: z.url(),
});

export const createCheckoutSessionResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        url: z.string(),
    }),
});

export const createPortalSessionBodySchema = z.object({
    returnUrl: z.url(),
});

export const createPortalSessionResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        url: z.string(),
    }),
});

export const webhookResponseSchema = z.object({
    message: z.string(),
});

// Used internally by StripeService to validate Stripe subscription metadata
export const subscriptionMetadataSchema = z.object({
    userId: z.string(),
    plan: z.enum(UPGRADABLE_PLANS),          // "Premium" | "Business"
});

export const getSubscriptionResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        plan: z.string(),
        stripeStatus: z.string().nullable(),
        currentPeriodEnd: z.date().nullable(),
        cancelAtPeriodEnd: z.boolean(),
        isTrial: z.boolean(),
    }),
});

export const changePlanBodySchema = z.object({
    plan: z.enum(UPGRADABLE_PLANS),          // "Premium" | "Business"
    interval: z.enum(BillingInterval),       // "monthly" | "yearly"
});

export const changePlanResponseSchema = z.object({
    message: z.string(),
});
```

### Supporting Types

```typescript
// src/lib/domain/billing/billing.types.ts
export enum BillingInterval {
    Monthly = "monthly",
    Yearly  = "yearly",
}

// src/lib/plan/plan.ts (uses Prisma-generated PaymentPlanEnum)
// PaymentPlanEnum = { Free = "free", Premium = "premium", Business = "business" }
export const UPGRADABLE_PLANS = [PaymentPlanEnum.Premium, PaymentPlanEnum.Business];
export const TRIAL_PERIOD_DAYS = 7;  // Applied to first-time subscribers
```

---

## Repository Methods

### SubscriptionRepository

Defined in `/src/database/repositories/subscription/subscription.repository.ts`. Extends `BaseRepository<"subscription">` (generic Prisma CRUD).

| Method | Signature | Description |
|--------|-----------|-------------|
| `findByUserId` | `(userId: string) => Promise<SubscriptionSelect \| null>` | Find subscription by the internal user UUID |
| `findByStripeSubscriptionId` | `(stripeSubscriptionId: string) => Promise<SubscriptionSelect \| null>` | Find subscription by Stripe subscription ID |
| `findByStripeCustomerId` | `(stripeCustomerId: string) => Promise<SubscriptionSelect \| null>` | Find subscription by Stripe customer ID |
| `saveStripeCustomer` | `(userId: string, stripeCustomerId: string) => Promise<void>` | Upsert a subscription record to store a new Stripe customer ID (before checkout) |
| `upsertByUserId` | `(userId: string, input: UpsertInput) => Promise<void>` | Create or update the full subscription record after a Stripe event |
| `clearSubscription` | `(stripeSubscriptionId: string) => Promise<void>` | Null out `stripeSubscriptionId`, `stripeStatus`, `currentPeriodEnd` on deletion |
| `clearCustomer` | `(stripeCustomerId: string) => Promise<void>` | Null out all Stripe fields and reset `cancelAtPeriodEnd` to `false` on customer deletion |

**`SubscriptionSelect` fields** (selected columns returned by all read methods):

| Column | Type | Description |
|--------|------|-------------|
| `id` | `string` (UUID) | Internal subscription record ID |
| `userId` | `string` (UUID) | Foreign key to `users.id` |
| `stripeCustomerId` | `string \| null` | Stripe customer ID (`cus_...`) |
| `stripeSubscriptionId` | `string \| null` | Stripe subscription ID (`sub_...`) |
| `stripeStatus` | `string \| null` | Stripe subscription status |
| `currentPeriodEnd` | `Date \| null` | End of the current billing period |
| `cancelAtPeriodEnd` | `boolean` | Whether the subscription is scheduled to cancel |

**`upsertByUserId` input shape:**

```typescript
{
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  stripeStatus: string;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
}
```

### Prisma Schema — Subscription Model

```prisma
model Subscription {
  id                   String    @id @default(uuid()) @db.Uuid
  stripeCustomerId     String?   @unique @map("stripe_customer_id")
  stripeSubscriptionId String?   @unique @map("stripe_subscription_id")
  stripeStatus         String?   @map("stripe_status")
  currentPeriodEnd     DateTime? @map("current_period_end")
  cancelAtPeriodEnd    Boolean   @default(false) @map("cancel_at_period_end")

  userId String @unique @map("user_id") @db.Uuid
  user   User   @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  @@map("subscriptions")
}
```

---

## Dependencies

Resolved via Awilix DI container. All dependencies are injected by parameter name at startup.

### BillingService (`createBillingService`)

| Parameter | Type | Source |
|-----------|------|--------|
| `config` | `EnvConfig` | `plugins/env.ts` — environment variables including Stripe price IDs |
| `stripe` | `Stripe` | `plugins/stripe.ts` — Stripe SDK instance |
| `userRepository` | `UserRepository` | `database/repositories/user/` |
| `subscriptionRepository` | `SubscriptionRepository` | `database/repositories/subscription/` |

### StripeService (`createStripeService`)

| Parameter | Type | Source |
|-----------|------|--------|
| `config` | `EnvConfig` | `plugins/env.ts` — includes `STRIPE_WEBHOOK_SECRET` |
| `stripe` | `Stripe` | `plugins/stripe.ts` |
| `userRepository` | `UserRepository` | `database/repositories/user/` |
| `subscriptionRepository` | `SubscriptionRepository` | `database/repositories/subscription/` |
| `emailService` | `EmailService` | `lib/email/email.service.ts` |

### BillingHandler (`createBillingHandler`)

| Parameter | Type | Source |
|-----------|------|--------|
| `billingService` | `BillingService` | Resolved from DI as `"billingService"` |
| `stripeService` | `StripeService` | Resolved from DI as `"stripeService"` |

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `STRIPE_SECRET_KEY` | Stripe API secret key (`sk_live_...` or `sk_test_...`) |
| `STRIPE_WEBHOOK_SECRET` | Webhook endpoint signing secret from the Stripe dashboard (`whsec_...`) |
| `STRIPE_PRICE_PREMIUM_MONTHLY_ID` | Stripe Price ID for the Premium plan billed monthly |
| `STRIPE_PRICE_PREMIUM_YEARLY_ID` | Stripe Price ID for the Premium plan billed yearly |
| `STRIPE_PRICE_BUSINESS_MONTHLY_ID` | Stripe Price ID for the Business plan billed monthly |
| `STRIPE_PRICE_BUSINESS_YEARLY_ID` | Stripe Price ID for the Business plan billed yearly |

---

## Email Notifications

The `StripeService` sends transactional emails via `EmailService` (Gmail/nodemailer) on the following events:

| Trigger Event | Email Subject | Condition |
|---------------|--------------|-----------|
| `checkout.session.completed` | `"Your subscription has started"` | Always; body varies based on `isTrial` |
| `customer.subscription.updated` | `"Your subscription has been cancelled"` | Only when `cancelAtPeriodEnd` transitions from `false` → `true` |
| `invoice.payment_failed` | `"Payment failed — action required"` | Always on payment failure |
| `customer.subscription.trial_will_end` | `"Your trial ends in 3 days"` | Always (~3 days before trial end) |

---

## Usage Examples

### Create a checkout session

```bash
curl -X POST https://api.example.com/api/billing/checkout \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "plan": "Premium",
    "interval": "monthly",
    "successUrl": "https://app.example.com/billing/success",
    "cancelUrl": "https://app.example.com/billing/cancel"
  }'
```

**Response:**
```json
{
  "message": "Checkout session created",
  "data": {
    "url": "https://checkout.stripe.com/c/pay/cs_test_..."
  }
}
```

---

### Open the customer billing portal

```bash
curl -X POST https://api.example.com/api/billing/portal \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "returnUrl": "https://app.example.com/settings/billing"
  }'
```

**Response:**
```json
{
  "message": "Portal session created",
  "data": {
    "url": "https://billing.stripe.com/session/..."
  }
}
```

---

### Get current subscription

```bash
curl -X GET https://api.example.com/api/billing/subscription \
  -H "Authorization: Bearer <access_token>"
```

**Response (active paid subscription):**
```json
{
  "message": "Subscription retrieved",
  "data": {
    "plan": "Premium",
    "stripeStatus": "active",
    "currentPeriodEnd": "2026-07-13T00:00:00.000Z",
    "cancelAtPeriodEnd": false,
    "isTrial": false
  }
}
```

**Response (trial subscription):**
```json
{
  "message": "Subscription retrieved",
  "data": {
    "plan": "Business",
    "stripeStatus": "trialing",
    "currentPeriodEnd": "2026-06-21T00:00:00.000Z",
    "cancelAtPeriodEnd": false,
    "isTrial": true
  }
}
```

**Response (no subscription / free user):**
```json
{
  "message": "Subscription retrieved",
  "data": {
    "plan": "Free",
    "stripeStatus": null,
    "currentPeriodEnd": null,
    "cancelAtPeriodEnd": false,
    "isTrial": false
  }
}
```

---

### Change subscription plan

```bash
curl -X POST https://api.example.com/api/billing/change-plan \
  -H "Authorization: Bearer <access_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "plan": "Business",
    "interval": "yearly"
  }'
```

**Response:**
```json
{
  "message": "Subscription plan updated"
}
```

---

### Stripe webhook (sent by Stripe, not the client)

```bash
curl -X POST https://api.example.com/api/billing/webhook \
  -H "stripe-signature: t=1718300000,v1=abc123..." \
  -H "Content-Type: application/json" \
  --data-binary @stripe_event_payload.json
```

**Response:**
```json
{
  "message": "Webhook processed"
}
```

> Note: The webhook endpoint must be registered in the Stripe Dashboard pointing to `https://api.example.com/api/billing/webhook`. Configure it to send the event types listed in the [Handled Event Types](#handled-event-types) section. The raw request body must reach the server unmodified — any reverse proxy must not re-encode the body.
