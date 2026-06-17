export enum PortfolioWorkerJob {
    PurgeExpiredPortfolios = "purge-expired-portfolios",
}

export type PortfolioJobPayloads = {
    [PortfolioWorkerJob.PurgeExpiredPortfolios]: object;
};

export enum PortfolioWorkerScheduler {
    PortfolioPurgeDaily = "portfolio-purge-daily",
}
