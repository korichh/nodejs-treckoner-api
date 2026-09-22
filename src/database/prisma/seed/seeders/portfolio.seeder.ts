import { PrismaClient } from "@prisma/client";
import { SEED_PORTFOLIOS } from "../data/portfolios.data.js";

export const seedPortfolios = async (
    prisma: PrismaClient,
    userId: string
): Promise<Map<string, string>> => {
    const portfolioIdByName = new Map<string, string>();

    for (const name of SEED_PORTFOLIOS) {
        const existing = await prisma.portfolio.findFirst({
            where: { userId, name, deletedAt: null },
        });

        const portfolio =
            existing ??
            (await prisma.portfolio.create({
                data: { userId, name },
            }));

        portfolioIdByName.set(name, portfolio.id);
    }

    return portfolioIdByName;
};
