import { BillingService } from "./billing.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { StripeService } from "@/modules/billing/stripe.service.js";
import {
    CreateCheckoutSessionBody,
    CreatePortalSessionBody,
    ChangePlanBody,
} from "@/lib/validation/billing/billing.schema.js";

export type BillingHandler = {
    createCheckoutSession: (
        request: FastifyRequest<{ Body: CreateCheckoutSessionBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    createPortalSession: (
        request: FastifyRequest<{ Body: CreatePortalSessionBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    getSubscription: (
        request: FastifyRequest,
        reply: FastifyReply
    ) => Promise<void>;

    changePlan: (
        request: FastifyRequest<{ Body: ChangePlanBody }>,
        reply: FastifyReply
    ) => Promise<void>;

    stripeWebhook: (
        request: FastifyRequest<{ Body: Buffer }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createBillingHandler = (
    billingService: BillingService,
    stripeService: StripeService
): BillingHandler => ({
    createCheckoutSession: async (request, reply) => {
        const data = await billingService.createCheckoutSession({
            userInfo: request.userInfo,
            body: request.body,
        });

        reply.send(data);
    },

    createPortalSession: async (request, reply) => {
        const data = await billingService.createPortalSession({
            userInfo: request.userInfo,
            body: request.body,
        });

        reply.send(data);
    },

    getSubscription: async (request, reply) => {
        const data = await billingService.getSubscription({
            userInfo: request.userInfo,
        });

        reply.send(data);
    },

    changePlan: async (request, reply) => {
        const data = await billingService.changePlan({
            userInfo: request.userInfo,
            body: request.body,
        });

        reply.send(data);
    },

    stripeWebhook: async (request, reply) => {
        const data = await stripeService.handleWebhook({
            headers: request.headers,
            body: request.body,
        });

        reply.send(data);
    },
});

addDIResolverName(createBillingHandler, "billingHandler");
