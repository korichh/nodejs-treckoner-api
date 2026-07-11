/* eslint-disable no-magic-numbers */
import { Prisma } from "@prisma/client";
import { LATEST_PORTFOLIOS_LIMIT } from "./portfolio.const.js";
import { computeTradeSummary } from "@/lib/domain/trade/trade.utils.js";
import { BinancePriceCacheEntry } from "@/lib/binance/binance.types.js";
import { PortfolioSelect } from "@/database/repositories/portfolio/portfolio.repository.const.js";
import {
    DashboardSummary,
    PortfolioValueSummary,
} from "@/lib/validation/portfolio/portfolio.schema.js";
import { PortfolioAssetSelect } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.const.js";

// "Today" is approximated from Binance's rolling 24h change percent (the
// same stat already shown elsewhere in the app) - working backwards from
// today's market value and % change to what it was worth 24h ago.
export const computeValueChangeToday = (
    marketValue: Prisma.Decimal,
    changePercent: string
): Prisma.Decimal => {
    const divisor = new Prisma.Decimal(changePercent).div(100).plus(1);

    if (!divisor.gt(0)) {
        return new Prisma.Decimal(0);
    }

    return marketValue.minus(marketValue.div(divisor));
};

// Core aggregation, scoped to whatever asset rows are passed in - one
// portfolio's rows for the single-portfolio overview, or every row across
// several portfolios for the dashboard. Shared by the plain fetch and the
// stream in both callers - the stream just recomputes this in memory from
// an updated price entries map on every tick, no re-fetch needed.
export const computePortfolioTotals = (
    assetRows: PortfolioAssetSelect[],
    priceEntries: Map<string, BinancePriceCacheEntry>
): PortfolioValueSummary => {
    let totalMarketValue = new Prisma.Decimal(0);
    let totalUnrealizedPnl = new Prisma.Decimal(0);
    let totalRealizedPnl = new Prisma.Decimal(0);
    let totalValueChangeToday = new Prisma.Decimal(0);

    for (const row of assetRows) {
        const entry = priceEntries.get(row.asset.symbol);
        const price = entry ? new Prisma.Decimal(entry.price) : null;
        const summary = computeTradeSummary(row, price);

        const marketValue = summary.marketValue
            ? new Prisma.Decimal(summary.marketValue)
            : new Prisma.Decimal(0);

        const unrealizedPnl = summary.unrealizedPnl
            ? new Prisma.Decimal(summary.unrealizedPnl)
            : new Prisma.Decimal(0);

        totalMarketValue = totalMarketValue.plus(marketValue);
        totalUnrealizedPnl = totalUnrealizedPnl.plus(unrealizedPnl);

        totalRealizedPnl = totalRealizedPnl.plus(
            new Prisma.Decimal(summary.realizedPnl)
        );

        if (entry && marketValue.gt(0)) {
            totalValueChangeToday = totalValueChangeToday.plus(
                computeValueChangeToday(marketValue, entry.priceChangePercent)
            );
        }
    }

    const costBasisHeld = totalMarketValue.minus(totalUnrealizedPnl);

    const unrealizedPnlPercent = costBasisHeld.gt(0)
        ? totalUnrealizedPnl.div(costBasisHeld).times(100).toString()
        : null;

    return {
        totalValue: totalMarketValue.toString(),
        totalValueChangeToday: totalValueChangeToday.toString(),
        unrealizedPnl: totalUnrealizedPnl.toString(),
        unrealizedPnlPercent,
        realizedPnl: totalRealizedPnl.toString(),
    };
};

export const buildDashboardSummary = (
    portfolios: PortfolioSelect[],
    assetRows: PortfolioAssetSelect[],
    priceEntries: Map<string, BinancePriceCacheEntry>
): DashboardSummary => {
    const totals = computePortfolioTotals(assetRows, priceEntries);

    const latestPortfolios = portfolios
        .slice(0, LATEST_PORTFOLIOS_LIMIT)
        .map((portfolio) => {
            const portfolioAssetRows = assetRows.filter(
                (row) => row.portfolioId === portfolio.id
            );

            const portfolioTotals = computePortfolioTotals(
                portfolioAssetRows,
                priceEntries
            );

            return {
                id: portfolio.id,
                name: portfolio.name,
                totalValue: portfolioTotals.totalValue,
                unrealizedPnl: portfolioTotals.unrealizedPnl,
            };
        });

    return {
        ...totals,
        portfolioCount: portfolios.length,
        latestPortfolios,
    };
};
