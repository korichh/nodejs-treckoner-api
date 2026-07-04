import { PrismaClient } from "@prisma/client";
import { createAssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { createPortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const createRepositories = (prisma: PrismaClient) => {
    return {
        asset: createAssetRepository(prisma),
        portfolio: createPortfolioRepository(prisma),
    };
};

export type Repositories = ReturnType<typeof createRepositories>;
