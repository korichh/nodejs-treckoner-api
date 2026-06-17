import { PrismaClient } from "@prisma/client";
import { createPortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const createRepositories = (prisma: PrismaClient) => {
    return {
        portfolio: createPortfolioRepository(prisma),
    };
};

export type Repositories = ReturnType<typeof createRepositories>;
