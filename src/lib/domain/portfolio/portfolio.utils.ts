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

type RowContribution = {
    marketValue: Prisma.Decimal;
    unrealizedPnl: Prisma.Decimal;
    valueChangeToday: Prisma.Decimal;
};

const ZERO_CONTRIBUTION: RowContribution = {
    marketValue: new Prisma.Decimal(0),
    unrealizedPnl: new Prisma.Decimal(0),
    valueChangeToday: new Prisma.Decimal(0),
};

const computeRowContribution = (
    row: PortfolioAssetSelect,
    entry: BinancePriceCacheEntry | undefined
): RowContribution => {
    const price = entry ? new Prisma.Decimal(entry.price) : null;
    const summary = computeTradeSummary(row, price);

    const marketValue = summary.marketValue
        ? new Prisma.Decimal(summary.marketValue)
        : new Prisma.Decimal(0);

    const unrealizedPnl = summary.unrealizedPnl
        ? new Prisma.Decimal(summary.unrealizedPnl)
        : new Prisma.Decimal(0);

    const valueChangeToday =
        entry && marketValue.gt(0)
            ? computeValueChangeToday(marketValue, entry.priceChangePercent)
            : new Prisma.Decimal(0);

    return { marketValue, unrealizedPnl, valueChangeToday };
};

export type PortfolioValueTracker = {
    getSummary: () => PortfolioValueSummary;
    // Patches just the rows for this symbol into the running totals -
    // O(rows holding this symbol), not O(all rows) - so a stream can call
    // this on every tick without re-summing the whole portfolio each time.
    applyTick: (symbol: string, entry: BinancePriceCacheEntry) => void;
};

// Builds the running totals once (O(assetRows)), then applyTick() keeps
// them current in O(1)-ish work per tick by subtracting each affected row's
// prior contribution and adding its new one, instead of resumming
// everything. realizedPnl is price-independent (pure trade history), so
// it's summed once here and never touched again.
export const createPortfolioValueTracker = (
    assetRows: PortfolioAssetSelect[],
    priceEntries: Map<string, BinancePriceCacheEntry>
): PortfolioValueTracker => {
    const rowsBySymbol = new Map<string, PortfolioAssetSelect[]>();
    const contributions = new Map<string, RowContribution>();

    let totalMarketValue = new Prisma.Decimal(0);
    let totalUnrealizedPnl = new Prisma.Decimal(0);
    let totalValueChangeToday = new Prisma.Decimal(0);
    let totalRealizedPnl = new Prisma.Decimal(0);

    for (const row of assetRows) {
        const bySymbol = rowsBySymbol.get(row.asset.symbol) ?? [];
        bySymbol.push(row);
        rowsBySymbol.set(row.asset.symbol, bySymbol);

        const entry = priceEntries.get(row.asset.symbol);
        const contribution = computeRowContribution(row, entry);

        contributions.set(row.id, contribution);

        totalMarketValue = totalMarketValue.plus(contribution.marketValue);

        totalUnrealizedPnl = totalUnrealizedPnl.plus(
            contribution.unrealizedPnl
        );

        totalValueChangeToday = totalValueChangeToday.plus(
            contribution.valueChangeToday
        );

        totalRealizedPnl = totalRealizedPnl.plus(
            new Prisma.Decimal(computeTradeSummary(row, null).realizedPnl)
        );
    }

    const getSummary = (): PortfolioValueSummary => {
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

    return {
        getSummary,
        applyTick: (symbol, entry) => {
            const rows = rowsBySymbol.get(symbol);

            if (!rows) {
                return;
            }

            for (const row of rows) {
                const previous = contributions.get(row.id) ?? ZERO_CONTRIBUTION;
                const next = computeRowContribution(row, entry);

                totalMarketValue = totalMarketValue
                    .minus(previous.marketValue)
                    .plus(next.marketValue);

                totalUnrealizedPnl = totalUnrealizedPnl
                    .minus(previous.unrealizedPnl)
                    .plus(next.unrealizedPnl);

                totalValueChangeToday = totalValueChangeToday
                    .minus(previous.valueChangeToday)
                    .plus(next.valueChangeToday);

                contributions.set(row.id, next);
            }
        },
    };
};

// One-shot totals for a REST response, where there's no stream of ticks to
// patch incrementally - just build a tracker and read its initial summary.
export const computePortfolioTotals = (
    assetRows: PortfolioAssetSelect[],
    priceEntries: Map<string, BinancePriceCacheEntry>
): PortfolioValueSummary =>
    createPortfolioValueTracker(assetRows, priceEntries).getSummary();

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
