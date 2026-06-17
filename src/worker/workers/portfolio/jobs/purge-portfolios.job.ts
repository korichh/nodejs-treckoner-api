import { logger } from "@/worker/lib/logger/logger.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const purgePortfoliosJob = async (
    portfolioRepository: PortfolioRepository
) => {
    logger.info("Starting portfolio purge");
    await portfolioRepository.purgeExpiredPortfolios();
    logger.info("Portfolio purge completed");
};
