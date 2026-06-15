import { PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";

export type OAuthAccountRepository = BaseRepository<"oAuthAccount"> & {
    findByProviderAccount: (
        provider: string,
        providerId: string
    ) => Promise<{ userId: string } | null>;

    linkAccount: (
        userId: string,
        provider: string,
        providerId: string
    ) => Promise<void>;
};

export const createOAuthAccountRepository = (
    prisma: PrismaClient
): OAuthAccountRepository => {
    const repository = generateRepository(prisma, "OAuthAccount");

    return {
        ...repository,

        findByProviderAccount: (provider, providerId) => {
            return prisma.oAuthAccount.findUnique({
                where: { provider_providerId: { provider, providerId } },
                select: { userId: true },
            });
        },

        linkAccount: async (userId, provider, providerId) => {
            await prisma.$transaction([
                prisma.oAuthAccount.create({
                    data: { userId, provider, providerId },
                }),

                prisma.user.update({
                    where: { id: userId },
                    data: { isVerified: true },
                }),
            ]);
        },
    };
};

addDIResolverName(createOAuthAccountRepository, "oauthAccountRepository");
