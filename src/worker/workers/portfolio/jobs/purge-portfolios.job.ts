import { logger } from "@/worker/lib/logger/logger.js";
import { AssetPriceQueue } from "@/worker/queues/asset-price/asset-price.queue.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { AssetPriceWorkerJob } from "@/worker/workers/asset-price/asset-price.types.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const purgePortfoliosJob = async (
    portfolioRepository: PortfolioRepository,
    assetRepository: AssetRepository,
    assetPriceQueue: AssetPriceQueue
) => {
    logger.info("Starting portfolio purge");

    await portfolioRepository.purgeExpiredPortfolios();

    const prunedSymbols = await assetRepository.pruneOrphanedAssets();

    if (prunedSymbols.length > 0) {
        logger.info({ count: prunedSymbols.length }, "Pruned orphaned assets");

        await Promise.all(
            prunedSymbols.map((symbol) =>
                assetPriceQueue.addTyped(AssetPriceWorkerJob.Unsubscribe, {
                    symbol,
                })
            )
        );
    }

    logger.info("Portfolio purge completed");
};
