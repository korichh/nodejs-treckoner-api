import Stripe from "stripe";
import { EnvConfig } from "@/plugins/env.js";
import { TRIAL_PERIOD_DAYS } from "@/lib/plan/plan.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserInfo } from "@/lib/domain/auth/user-info.types.js";
import { localization } from "@/lib/localization/localization.js";
import { getPriceIdFromPlan } from "@/lib/stripe/stripe.utils.js";
import { BadRequestError, NotFoundError } from "@/lib/errors/errors.js";

import { UserRepository } from "@/database/repositories/user/user.repository.js";
import { SubscriptionRepository } from "@/database/repositories/subscription/subscription.repository.js";
import {
    ChangePlanBody,
    ChangePlanResponse,
    CreateCheckoutSessionBody,
    CreateCheckoutSessionResponse,
    CreatePortalSessionBody,
    CreatePortalSessionResponse,
    GetSubscriptionResponse,
} from "@/lib/validation/billing/billing.schema.js";

export type BillingService = {
    createCheckoutSession: (args: {
        userInfo: UserInfo;
        body: CreateCheckoutSessionBody;
    }) => Promise<CreateCheckoutSessionResponse>;

    createPortalSession: (args: {
        userInfo: UserInfo;
        body: CreatePortalSessionBody;
    }) => Promise<CreatePortalSessionResponse>;

    getSubscription: (args: {
        userInfo: UserInfo;
    }) => Promise<GetSubscriptionResponse>;

    changePlan: (args: {
        userInfo: UserInfo;
        body: ChangePlanBody;
    }) => Promise<ChangePlanResponse>;
};

export const createBillingService = (
    config: EnvConfig,
    stripe: Stripe,
    userRepository: UserRepository,
    subscriptionRepository: SubscriptionRepository
): BillingService => ({
    createCheckoutSession: async ({ userInfo, body }) => {
        const { plan, interval, successUrl, cancelUrl } = body;

        const subscription = await subscriptionRepository.findByUserId(
            userInfo.id
        );

        if (subscription?.stripeSubscriptionId) {
            throw BadRequestError(
                localization.billing.activeSubscriptionExists
            );
        }

        let stripeCustomerId = subscription?.stripeCustomerId;

        if (!stripeCustomerId) {
            const user = await userRepository.findUserById(userInfo.id);

            const customer = await stripe.customers.create({
                email: user?.email,
            });

            stripeCustomerId = customer.id;

            await subscriptionRepository.saveStripeCustomer(
                userInfo.id,
                stripeCustomerId
            );
        }

        const priceId = getPriceIdFromPlan(plan, interval, config);

        const session = await stripe.checkout.sessions.create({
            customer: stripeCustomerId,
            mode: "subscription",
            line_items: [{ price: priceId, quantity: 1 }],
            subscription_data: {
                ...(!subscription && { trial_period_days: TRIAL_PERIOD_DAYS }),
                metadata: { userId: userInfo.id, plan },
            },
            success_url: successUrl,
            cancel_url: cancelUrl,
        });

        if (!session.url) {
            throw BadRequestError(localization.billing.noCheckoutSession);
        }

        return {
            message: localization.billing.createCheckoutSession,
            data: { url: session.url },
        };
    },

    createPortalSession: async ({ userInfo, body }) => {
        const { returnUrl } = body;

        const subscription = await subscriptionRepository.findByUserId(
            userInfo.id
        );

        if (!subscription?.stripeCustomerId) {
            throw NotFoundError(localization.billing.subscriptionNotFound);
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: subscription.stripeCustomerId,
            return_url: returnUrl,
        });

        return {
            message: localization.billing.createPortalSession,
            data: { url: session.url },
        };
    },

    getSubscription: async ({ userInfo }) => {
        const subscription = await subscriptionRepository.findByUserId(
            userInfo.id
        );

        return {
            message: localization.billing.getSubscription,
            data: {
                plan: userInfo.paymentPlan,
                stripeStatus: subscription?.stripeStatus ?? null,
                currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
                cancelAtPeriodEnd: subscription?.cancelAtPeriodEnd ?? false,
                isTrial: subscription?.stripeStatus === "trialing",
            },
        };
    },

    changePlan: async ({ userInfo, body }) => {
        const { plan, interval } = body;

        const subscription = await subscriptionRepository.findByUserId(
            userInfo.id
        );

        if (!subscription?.stripeSubscriptionId) {
            throw BadRequestError(localization.billing.noActiveSubscription);
        }

        const stripeSubscription = await stripe.subscriptions.retrieve(
            subscription.stripeSubscriptionId
        );

        const currentItem = stripeSubscription.items.data[0];
        const newPriceId = getPriceIdFromPlan(plan, interval, config);

        if (currentItem?.price.id === newPriceId) {
            throw BadRequestError(localization.billing.activeSubscriptionExists);
        }

        await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
            items: [{ id: currentItem?.id, price: newPriceId }],
            proration_behavior: "always_invoice",
        });

        return { message: localization.billing.planChanged };
    },
});

addDIResolverName(createBillingService, "billingService");
