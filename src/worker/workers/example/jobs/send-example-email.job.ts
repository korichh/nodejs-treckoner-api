import { logger } from "@/worker/lib/logger/logger.js";
import { ExampleJobPayloads, ExampleWorkerJob } from "../example.types.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";

export const sendExampleEmailJob = async (
    payload: ExampleJobPayloads[ExampleWorkerJob.SendExampleEmail],
    portfolioRepository: PortfolioRepository
) => {
    const { to, subject, body } = payload;

    logger.info({ to, subject, body }, "Sending example email");

    const portfoliosCount = await portfolioRepository.count();

    logger.info({ portfoliosCount }, "Number of user portfolios");
};
