/* eslint-disable no-magic-numbers */
import Stripe from "stripe";
import { IncomingHttpHeaders } from "http";
import { EnvConfig } from "@/plugins/env.js";
import { Bullmq } from "@/plugins/bullmq.js";
import { PaymentPlanEnum } from "@prisma/client";
import { BadRequestError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { EmailWorkerJob } from "@/worker/workers/email/email.types.js";
import { UserRepository } from "@/database/repositories/user/user.repository.js";
import {
    getPlanFromPriceId,
    resolveStripeId,
} from "@/lib/stripe/stripe.utils.js";
import { SubscriptionRepository } from "@/database/repositories/subscription/subscription.repository.js";
import {
    WebhookResponse,
    subscriptionMetadataSchema,
} from "@/lib/validation/billing/billing.schema.js";

export type StripeService = {
    handleWebhook: (args: {
        headers: IncomingHttpHeaders;
        body: Buffer;
    }) => Promise<WebhookResponse>;
};

export const createStripeService = (
    config: EnvConfig,
    stripe: Stripe,
    userRepository: UserRepository,
    subscriptionRepository: SubscriptionRepository,
    bullmq: Bullmq
): StripeService => ({
    handleWebhook: async ({ headers, body }) => {
        const signature = String(headers["stripe-signature"]);

        let event: Stripe.Event;

        try {
            event = stripe.webhooks.constructEvent(
                body,
                signature,
                config.STRIPE_WEBHOOK_SECRET
            );
        } catch {
            throw BadRequestError(localization.billing.invalidWebhookSignature);
        }

        switch (event.type) {
        case "checkout.session.completed": {
            const session = event.data.object;

            const stripeSubscriptionId = resolveStripeId(
                session.subscription
            );

            const stripeCustomerId = resolveStripeId(session.customer);

            if (!stripeSubscriptionId || !stripeCustomerId) {
                break;
            }

            const stripeSubscription =
                    await stripe.subscriptions.retrieve(stripeSubscriptionId);

            const metadata = subscriptionMetadataSchema.safeParse(
                stripeSubscription.metadata
            );

            if (!metadata.success) {
                break;
            }

            const { userId, plan } = metadata.data;

            await subscriptionRepository.upsertByUserId(userId, {
                stripeCustomerId,
                stripeSubscriptionId,
                stripeStatus: stripeSubscription.status,
                currentPeriodEnd: new Date(
                    (stripeSubscription.items.data[0]?.current_period_end ??
                            0) * 1000
                ),
                cancelAtPeriodEnd: stripeSubscription.cancel_at_period_end,
            });

            await userRepository.updatePaymentPlan(userId, plan);

            const user = await userRepository.findUserById(userId);

            if (user) {
                await bullmq.emailQueue.addTyped(
                    EmailWorkerJob.SendSubscriptionStartedEmail,
                    {
                        to: user.email,
                        plan,
                        isTrial: stripeSubscription.status === "trialing",
                    }
                );
            }

            break;
        }

        case "customer.subscription.updated": {
            const stripeSubscription = event.data.object;

            const priceId =
                    stripeSubscription.items.data[0]?.price.id ?? "";

            const plan = getPlanFromPriceId(priceId, config);

            const stripeCustomerId = resolveStripeId(
                stripeSubscription.customer
            );

            const subscription =
                    await subscriptionRepository.findByStripeSubscriptionId(
                        stripeSubscription.id
                    );

            if (!subscription || !stripeCustomerId) {
                break;
            }

            const previouslyCancelled = subscription.cancelAtPeriodEnd;

            await subscriptionRepository.upsertByUserId(
                subscription.userId,
                {
                    stripeCustomerId,
                    stripeSubscriptionId: stripeSubscription.id,
                    stripeStatus: stripeSubscription.status,
                    currentPeriodEnd: new Date(
                        (stripeSubscription.items.data[0]
                            ?.current_period_end ?? 0) * 1000
                    ),
                    cancelAtPeriodEnd:
                            stripeSubscription.cancel_at_period_end,
                }
            );

            if (
                plan &&
                    (stripeSubscription.status === "active" ||
                        stripeSubscription.status === "trialing")
            ) {
                await userRepository.updatePaymentPlan(
                    subscription.userId,
                    plan
                );
            }

            if (
                !previouslyCancelled &&
                    stripeSubscription.cancel_at_period_end
            ) {
                const user = await userRepository.findUserById(
                    subscription.userId
                );

                if (user) {
                    await bullmq.emailQueue.addTyped(
                        EmailWorkerJob.SendSubscriptionCancelledEmail,
                        { to: user.email }
                    );
                }
            }

            break;
        }

        case "customer.subscription.deleted": {
            const stripeSubscription = event.data.object;

            const subscription =
                    await subscriptionRepository.findByStripeSubscriptionId(
                        stripeSubscription.id
                    );

            if (!subscription) {
                break;
            }

            await subscriptionRepository.clearSubscription(
                stripeSubscription.id
            );

            await userRepository.updatePaymentPlan(
                subscription.userId,
                PaymentPlanEnum.Free
            );

            break;
        }

        case "invoice.payment_succeeded": {
            const invoice = event.data.object;

            const stripeSubscriptionId = resolveStripeId(
                invoice.parent?.subscription_details?.subscription
            );

            if (!stripeSubscriptionId) {
                break;
            }

            const stripeSubscription =
                    await stripe.subscriptions.retrieve(stripeSubscriptionId);

            const subscription =
                    await subscriptionRepository.findByStripeSubscriptionId(
                        stripeSubscriptionId
                    );

            if (!subscription?.stripeCustomerId) {
                break;
            }

            await subscriptionRepository.upsertByUserId(
                subscription.userId,
                {
                    stripeCustomerId: subscription.stripeCustomerId,
                    stripeSubscriptionId,
                    stripeStatus: stripeSubscription.status,
                    currentPeriodEnd: new Date(
                        (stripeSubscription.items.data[0]
                            ?.current_period_end ?? 0) * 1000
                    ),
                    cancelAtPeriodEnd:
                            stripeSubscription.cancel_at_period_end,
                }
            );

            break;
        }

        case "invoice.payment_failed": {
            const invoice = event.data.object;

            const stripeSubscriptionId = resolveStripeId(
                invoice.parent?.subscription_details?.subscription
            );

            if (!stripeSubscriptionId) {
                break;
            }

            const subscription =
                    await subscriptionRepository.findByStripeSubscriptionId(
                        stripeSubscriptionId
                    );

            if (
                !subscription?.currentPeriodEnd ||
                    !subscription.stripeCustomerId
            ) {
                break;
            }

            await subscriptionRepository.upsertByUserId(
                subscription.userId,
                {
                    stripeCustomerId: subscription.stripeCustomerId,
                    stripeSubscriptionId,
                    stripeStatus: "past_due",
                    currentPeriodEnd: subscription.currentPeriodEnd,
                    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
                }
            );

            const user = await userRepository.findUserById(
                subscription.userId
            );

            if (user) {
                await bullmq.emailQueue.addTyped(
                    EmailWorkerJob.SendPaymentFailedEmail,
                    { to: user.email }
                );
            }

            break;
        }

        case "customer.subscription.trial_will_end": {
            const stripeSubscription = event.data.object;

            const subscription =
                    await subscriptionRepository.findByStripeSubscriptionId(
                        stripeSubscription.id
                    );

            if (!subscription) {
                break;
            }

            const user = await userRepository.findUserById(
                subscription.userId
            );

            if (user) {
                await bullmq.emailQueue.addTyped(
                    EmailWorkerJob.SendTrialEndingEmail,
                    { to: user.email }
                );
            }

            break;
        }

        case "customer.deleted": {
            const customer = event.data.object;

            const subscription =
                    await subscriptionRepository.findByStripeCustomerId(
                        customer.id
                    );

            if (!subscription) {
                break;
            }

            await subscriptionRepository.clearCustomer(customer.id);

            await userRepository.updatePaymentPlan(
                subscription.userId,
                PaymentPlanEnum.Free
            );

            break;
        }
        }

        return { message: localization.billing.webhookProcessed };
    },
});

addDIResolverName(createStripeService, "stripeService");
