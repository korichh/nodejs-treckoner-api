import { Prisma } from "@prisma/client";

export const subscriptionSelectFields = {
    id: true,
    userId: true,
    stripeCustomerId: true,
    stripeSubscriptionId: true,
    stripeStatus: true,
    currentPeriodEnd: true,
    cancelAtPeriodEnd: true,
} satisfies Prisma.SubscriptionSelect;

export type SubscriptionSelect = Prisma.SubscriptionGetPayload<{
    select: typeof subscriptionSelectFields;
}>;
