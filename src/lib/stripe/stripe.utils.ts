import { EnvConfig } from "@/plugins/env.js";
import { PaymentPlanEnum } from "@prisma/client";
import { BillingInterval } from "@/lib/domain/billing/billing.types.js";

export const resolveStripeId = (
    value: string | { id: string } | null | undefined
): string | null => {
    if (!value) {return null;}

    return typeof value === "string" ? value : value.id;
};

export const getPlanFromPriceId = (
    priceId: string,
    config: EnvConfig
): PaymentPlanEnum | null => {
    const premiumPriceIds = [
        config.STRIPE_PRICE_PREMIUM_MONTHLY_ID,
        config.STRIPE_PRICE_PREMIUM_YEARLY_ID,
    ];

    const businessPriceIds = [
        config.STRIPE_PRICE_BUSINESS_MONTHLY_ID,
        config.STRIPE_PRICE_BUSINESS_YEARLY_ID,
    ];

    if (premiumPriceIds.includes(priceId)) {
        return PaymentPlanEnum.Premium;
    }

    if (businessPriceIds.includes(priceId)) {
        return PaymentPlanEnum.Business;
    }

    return null;
};

export const getPriceIdFromPlan = (
    plan: PaymentPlanEnum,
    interval: BillingInterval,
    config: EnvConfig
): string => {
    if (plan === PaymentPlanEnum.Premium) {
        return interval === BillingInterval.Monthly
            ? config.STRIPE_PRICE_PREMIUM_MONTHLY_ID
            : config.STRIPE_PRICE_PREMIUM_YEARLY_ID;
    }

    return interval === BillingInterval.Monthly
        ? config.STRIPE_PRICE_BUSINESS_MONTHLY_ID
        : config.STRIPE_PRICE_BUSINESS_YEARLY_ID;
};
