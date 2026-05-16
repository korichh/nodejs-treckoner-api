import { dayjs } from "@/lib/date/date.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { PrismaClient, TokenTypeEnum } from "@prisma/client";
import { TokenSelect, tokenSelectFields } from "./token.repository.const.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";

export type TokenRepository = BaseRepository<"token"> & {
    findValidToken: (token: string) => Promise<TokenSelect | null>;

    createRefreshToken: (
        userId: string,
        input: { token: string; expiresAt: Date }
    ) => Promise<void>;

    rotateRefreshToken: (
        userId: string,
        token: string,
        input: { token: string; expiresAt: Date }
    ) => Promise<void>;

    createResetPasswordToken: (
        userId: string,
        input: { token: string; expiresAt: Date }
    ) => Promise<void>;

    createEmailVerificationToken: (
        userId: string,
        input: { token: string; expiresAt: Date }
    ) => Promise<void>;

    deleteEmailVerificationTokensByUser: (userId: string) => Promise<void>;

    deleteByToken: (token: string) => Promise<void>;
};

export const createTokenRepository = (
    prisma: PrismaClient
): TokenRepository => {
    const repository = generateRepository(prisma, "Token");

    return {
        ...repository,

        findValidToken: (token) => {
            return prisma.token.findUnique({
                where: { token, expiresAt: { gte: dayjs.utc().toDate() } },
                select: tokenSelectFields,
            });
        },

        createRefreshToken: async (userId, input) => {
            await prisma.$transaction([
                prisma.token.deleteMany({
                    where: {
                        userId,
                        type: TokenTypeEnum.Refresh,
                        expiresAt: { lt: dayjs.utc().toDate() },
                    },
                }),

                prisma.token.create({
                    data: { ...input, userId, type: TokenTypeEnum.Refresh },
                }),
            ]);
        },

        rotateRefreshToken: async (userId, token, input) => {
            await prisma.$transaction([
                prisma.token.deleteMany({
                    where: {
                        OR: [
                            { token },
                            {
                                userId,
                                type: TokenTypeEnum.Refresh,
                                expiresAt: { lt: dayjs.utc().toDate() },
                            },
                        ],
                    },
                }),

                prisma.token.create({
                    data: { ...input, userId, type: TokenTypeEnum.Refresh },
                }),
            ]);
        },

        createResetPasswordToken: async (userId, input) => {
            await prisma.$transaction([
                prisma.token.deleteMany({
                    where: {
                        userId,
                        type: TokenTypeEnum.ResetPassword,
                        expiresAt: { lt: dayjs.utc().toDate() },
                    },
                }),

                prisma.token.create({
                    data: {
                        ...input,
                        userId,
                        type: TokenTypeEnum.ResetPassword,
                    },
                }),
            ]);
        },

        createEmailVerificationToken: async (userId, input) => {
            await prisma.$transaction([
                prisma.token.deleteMany({
                    where: {
                        userId,
                        type: TokenTypeEnum.EmailVerification,
                    },
                }),

                prisma.token.create({
                    data: {
                        ...input,
                        userId,
                        type: TokenTypeEnum.EmailVerification,
                    },
                }),
            ]);
        },

        deleteEmailVerificationTokensByUser: async (userId) => {
            await prisma.token.deleteMany({
                where: { userId, type: TokenTypeEnum.EmailVerification },
            });
        },

        deleteByToken: async (token) => {
            await prisma.token.deleteMany({ where: { token } });
        },
    };
};

addDIResolverName(createTokenRepository, "tokenRepository");
