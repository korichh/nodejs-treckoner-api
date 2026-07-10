import { PrismaClient } from "@prisma/client";
import { createAssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { createPortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import { createPriceAlertRepository } from "@/database/repositories/price-alert/price-alert.repository.js";

export const createRepositories = (prisma: PrismaClient) => {
    const asset = createAssetRepository(prisma);

    return {
        asset,
        portfolio: createPortfolioRepository(prisma),
        priceAlert: createPriceAlertRepository(prisma, asset),
    };
};

export type Repositories = ReturnType<typeof createRepositories>;
