import { FastifyInstance } from "fastify";
import { BillingHandler } from "./billing.handler.js";
import {
    createCheckoutSessionBodySchema,
    createCheckoutSessionResponseSchema,
    createPortalSessionBodySchema,
    createPortalSessionResponseSchema,
    webhookResponseSchema,
    getSubscriptionResponseSchema,
    changePlanBodySchema,
    changePlanResponseSchema,
} from "@/lib/validation/billing/billing.schema.js";

enum BillingRoutes {
    Checkout = "/checkout",
    Portal = "/portal",
    Subscription = "/subscription",
    ChangePlan = "/change-plan",
    Webhook = "/webhook",
}

export const createBillingRoutes = (
    fastify: FastifyInstance,
    billingHandler: BillingHandler
) => {
    fastify.post(
        BillingRoutes.Checkout,
        {
            preHandler: [fastify.authenticate, fastify.checkAccess],
            schema: {
                tags: ["billing"],
                summary: "Create Stripe checkout session",
                body: createCheckoutSessionBodySchema,
                response: {
                    200: createCheckoutSessionResponseSchema,
                },
            },
        },
        billingHandler.createCheckoutSession
    );

    fastify.post(
        BillingRoutes.Portal,
        {
            preHandler: [fastify.authenticate, fastify.checkAccess],
            schema: {
                tags: ["billing"],
                summary: "Create Stripe customer portal session",
                body: createPortalSessionBodySchema,
                response: {
                    200: createPortalSessionResponseSchema,
                },
            },
        },
        billingHandler.createPortalSession
    );

    fastify.get(
        BillingRoutes.Subscription,
        {
            preHandler: [fastify.authenticate, fastify.checkAccess],
            schema: {
                tags: ["billing"],
                summary: "Get subscription details",
                response: {
                    200: getSubscriptionResponseSchema,
                },
            },
        },
        billingHandler.getSubscription
    );

    fastify.post(
        BillingRoutes.ChangePlan,
        {
            preHandler: [fastify.authenticate, fastify.checkAccess],
            schema: {
                tags: ["billing"],
                summary: "Change subscription plan",
                body: changePlanBodySchema,
                response: {
                    200: changePlanResponseSchema,
                },
            },
        },
        billingHandler.changePlan
    );

    fastify.register(async (instance) => {
        instance.addContentTypeParser(
            "application/json",
            { parseAs: "buffer" },
            (_req, body, done) => done(null, body)
        );

        instance.post(
            BillingRoutes.Webhook,
            {
                schema: {
                    tags: ["billing"],
                    summary: "Handle Stripe webhook",
                    response: {
                        200: webhookResponseSchema,
                    },
                },
            },
            billingHandler.stripeWebhook
        );
    });
};
