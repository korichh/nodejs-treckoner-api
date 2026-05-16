import { z } from "zod";
import { UPGRADABLE_PLANS } from "@/lib/plan/plan.js";
import { BillingInterval } from "@/lib/domain/billing/billing.types.js";

export const createCheckoutSessionBodySchema = z.object({
    plan: z.enum(UPGRADABLE_PLANS),
    interval: z.enum(BillingInterval),
    successUrl: z.url(),
    cancelUrl: z.url(),
});

export type CreateCheckoutSessionBody = z.infer<
    typeof createCheckoutSessionBodySchema
>;

export const createCheckoutSessionResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        url: z.string(),
    }),
});

export type CreateCheckoutSessionResponse = z.infer<
    typeof createCheckoutSessionResponseSchema
>;

export const createPortalSessionBodySchema = z.object({
    returnUrl: z.url(),
});

export type CreatePortalSessionBody = z.infer<
    typeof createPortalSessionBodySchema
>;

export const createPortalSessionResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        url: z.string(),
    }),
});

export type CreatePortalSessionResponse = z.infer<
    typeof createPortalSessionResponseSchema
>;

export const webhookResponseSchema = z.object({
    message: z.string(),
});

export type WebhookResponse = z.infer<typeof webhookResponseSchema>;

export const subscriptionMetadataSchema = z.object({
    userId: z.string(),
    plan: z.enum(UPGRADABLE_PLANS),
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

export type GetSubscriptionResponse = z.infer<
    typeof getSubscriptionResponseSchema
>;

export const changePlanBodySchema = z.object({
    plan: z.enum(UPGRADABLE_PLANS),
    interval: z.enum(BillingInterval),
});

export type ChangePlanBody = z.infer<typeof changePlanBodySchema>;

export const changePlanResponseSchema = z.object({
    message: z.string(),
});

export type ChangePlanResponse = z.infer<typeof changePlanResponseSchema>;
