import { logger } from "@/worker/lib/logger/logger.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const purgePortfoliosJob = async (
    portfolioRepository: PortfolioRepository,
    assetRepository: AssetRepository
) => {
    logger.info("Starting portfolio purge");

    await portfolioRepository.purgeExpiredPortfolios();

    const pruned = await assetRepository.pruneOrphanedAssets();

    if (pruned > 0) {
        logger.info({ count: pruned }, "Pruned orphaned assets");
    }

    logger.info("Portfolio purge completed");
};
