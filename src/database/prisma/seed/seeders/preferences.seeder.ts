import { PrismaClient } from "@prisma/client";

export const seedPreferences = (
    prisma: PrismaClient,
    userId: string,
    lastPortfolioId: string | undefined
): Promise<unknown> =>
    prisma.userPreferences.upsert({
        where: { userId },
        create: { userId, lastPortfolioId },
        update: { lastPortfolioId },
    });
