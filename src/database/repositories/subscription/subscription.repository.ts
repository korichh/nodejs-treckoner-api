import { PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    SubscriptionSelect,
    subscriptionSelectFields,
} from "./subscription.repository.const.js";

export type SubscriptionRepository = BaseRepository<"subscription"> & {
    findByUserId: (userId: string) => Promise<SubscriptionSelect | null>;

    findByStripeSubscriptionId: (
        stripeSubscriptionId: string
    ) => Promise<SubscriptionSelect | null>;

    findByStripeCustomerId: (
        stripeCustomerId: string
    ) => Promise<SubscriptionSelect | null>;

    saveStripeCustomer: (
        userId: string,
        stripeCustomerId: string
    ) => Promise<void>;

    upsertByUserId: (
        userId: string,
        input: {
            stripeCustomerId: string;
            stripeSubscriptionId: string;
            stripeStatus: string;
            currentPeriodEnd: Date;
            cancelAtPeriodEnd: boolean;
        }
    ) => Promise<void>;

    clearSubscription: (stripeSubscriptionId: string) => Promise<void>;

    clearCustomer: (stripeCustomerId: string) => Promise<void>;
};

export const createSubscriptionRepository = (
    prisma: PrismaClient
): SubscriptionRepository => {
    const repository = generateRepository(prisma, "Subscription");

    return {
        ...repository,

        findByUserId: (userId) => {
            return prisma.subscription.findUnique({
                where: { userId },
                select: subscriptionSelectFields,
            });
        },

        findByStripeSubscriptionId: (stripeSubscriptionId) => {
            return prisma.subscription.findUnique({
                where: { stripeSubscriptionId },
                select: subscriptionSelectFields,
            });
        },

        findByStripeCustomerId: (stripeCustomerId) => {
            return prisma.subscription.findUnique({
                where: { stripeCustomerId },
                select: subscriptionSelectFields,
            });
        },

        saveStripeCustomer: async (userId, stripeCustomerId) => {
            await prisma.subscription.upsert({
                where: { userId },
                create: { userId, stripeCustomerId },
                update: { stripeCustomerId },
                select: { id: true },
            });
        },

        upsertByUserId: async (userId, input) => {
            await prisma.subscription.upsert({
                where: { userId },
                create: { userId, ...input },
                update: input,
                select: { id: true },
            });
        },

        clearSubscription: async (stripeSubscriptionId) => {
            await prisma.subscription.update({
                where: { stripeSubscriptionId },
                data: {
                    stripeSubscriptionId: null,
                    stripeStatus: null,
                    currentPeriodEnd: null,
                },
                select: { id: true },
            });
        },

        clearCustomer: async (stripeCustomerId) => {
            await prisma.subscription.update({
                where: { stripeCustomerId },
                data: {
                    stripeCustomerId: null,
                    stripeSubscriptionId: null,
                    stripeStatus: null,
                    currentPeriodEnd: null,
                    cancelAtPeriodEnd: false,
                },
                select: { id: true },
            });
        },
    };
};

addDIResolverName(createSubscriptionRepository, "subscriptionRepository");
