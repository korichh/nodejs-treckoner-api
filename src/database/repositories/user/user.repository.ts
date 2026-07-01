import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { PaymentPlanEnum, PrismaClient } from "@prisma/client";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    UserRegisterSelect,
    UserSelect,
    userRegisterSelectFields,
    userSelectFields,
} from "./user.repository.const.js";

export type UserRepository = BaseRepository<"user"> & {
    updatePaymentPlan: (userId: string, plan: PaymentPlanEnum) => Promise<void>;

    updateUser: (
        userId: string,
        data: { firstName?: string; lastName?: string }
    ) => Promise<UserSelect>;

    findUserById: (id: string) => Promise<UserSelect | null>;

    findUserByEmail: (email: string) => Promise<UserSelect | null>;

    findUserForRegister: (email: string) => Promise<UserRegisterSelect | null>;

    createUser: (input: {
        email: string;
        firstName: string;
        lastName: string;
    }) => Promise<UserSelect>;

    createOAuthUser: (input: {
        email: string;
        firstName: string;
        lastName: string;
        provider: string;
        providerId: string;
    }) => Promise<UserSelect>;

    verifyUser: (userId: string) => Promise<void>;

    setPassword: (userId: string, passwordHash: string) => Promise<void>;

    resetPassword: (userId: string, passwordHash: string) => Promise<void>;
};

export const createUserRepository = (prisma: PrismaClient): UserRepository => {
    const repository = generateRepository(prisma, "User");

    return {
        ...repository,

        findUserById: (id) => {
            return prisma.user.findUnique({
                where: { id },
                select: userSelectFields,
            });
        },

        findUserByEmail: (email) => {
            return prisma.user.findUnique({
                where: { email },
                select: userSelectFields,
            });
        },

        findUserForRegister: (email) => {
            return prisma.user.findUnique({
                where: { email },
                select: userRegisterSelectFields,
            });
        },

        createUser: (input) => {
            return prisma.user.create({
                data: input,
                select: userSelectFields,
            });
        },

        createOAuthUser: ({ provider, providerId, ...userData }) => {
            return prisma.user.create({
                data: {
                    ...userData,
                    isVerified: true,
                    oauthAccounts: {
                        create: { provider, providerId },
                    },
                },
                select: userSelectFields,
            });
        },

        verifyUser: async (userId) => {
            await prisma.user.update({
                where: { id: userId },
                data: { isVerified: true },
                select: { id: true },
            });
        },

        setPassword: async (userId, passwordHash) => {
            await prisma.user.update({
                where: { id: userId },
                data: { passwordHash },
                select: { id: true },
            });
        },

        updateUser: (userId, data) =>
            prisma.user.update({
                where: { id: userId },
                data,
                select: userSelectFields,
            }),

        updatePaymentPlan: async (userId, plan) => {
            await prisma.user.update({
                where: { id: userId },
                data: { paymentPlan: plan },
                select: { id: true },
            });
        },

        resetPassword: async (userId, passwordHash) => {
            await prisma.$transaction([
                prisma.user.update({
                    where: { id: userId },
                    data: { passwordHash },
                    select: { id: true },
                }),

                prisma.token.deleteMany({
                    where: { userId },
                }),
            ]);
        },
    };
};

addDIResolverName(createUserRepository, "userRepository");
