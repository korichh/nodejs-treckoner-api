export const SEED_PORTFOLIOS = ["Main Portfolio", "Altcoin Bag"] as const;

export type SeedPortfolioName = (typeof SEED_PORTFOLIOS)[number];
