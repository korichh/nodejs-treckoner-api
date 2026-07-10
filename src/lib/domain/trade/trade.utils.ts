import { Prisma, TradeSideEnum } from "@prisma/client";
import { AssetSummary } from "@/lib/validation/trade/trade.schema.js";
import { AssetSelect } from "@/database/repositories/asset/asset.repository.const.js";
import {
    PortfolioAssetSelect,
    PortfolioAssetDelta,
} from "@/database/repositories/portfolio-asset/portfolio-asset.repository.const.js";

export const toAssetShape = (asset: AssetSelect) => ({
    id: asset.id,
    symbol: asset.symbol,
    baseAsset: asset.baseAsset,
    baseAssetName: asset.baseAssetName,
    quoteAsset: asset.quoteAsset,
    status: asset.status,
    isSpotTradingAllowed: asset.isSpotTradingAllowed,
});

export const tradeToDelta = (
    {
        side,
        price,
        amount,
    }: {
        side: TradeSideEnum;
        price: Prisma.Decimal;
        amount: Prisma.Decimal;
    },
    sign: 1 | -1
): PortfolioAssetDelta => {
    const value = price.times(amount).times(sign);
    const signedAmount = amount.times(sign);

    return {
        totalBought:
            side === TradeSideEnum.Buy ? signedAmount : new Prisma.Decimal(0),
        totalBoughtValue:
            side === TradeSideEnum.Buy ? value : new Prisma.Decimal(0),
        totalSold:
            side === TradeSideEnum.Sell ? signedAmount : new Prisma.Decimal(0),
        totalSoldValue:
            side === TradeSideEnum.Sell ? value : new Prisma.Decimal(0),
        tradeCount: sign,
    };
};

export const combineDeltas = (
    addDelta: PortfolioAssetDelta,
    removeDelta: PortfolioAssetDelta
): PortfolioAssetDelta => {
    return {
        totalBought: removeDelta.totalBought.plus(addDelta.totalBought),
        totalBoughtValue: removeDelta.totalBoughtValue.plus(
            addDelta.totalBoughtValue
        ),
        totalSold: removeDelta.totalSold.plus(addDelta.totalSold),
        totalSoldValue: removeDelta.totalSoldValue.plus(
            addDelta.totalSoldValue
        ),
        tradeCount: 0,
    };
};

export const computeTradeSummary = (
    portfolioAsset: PortfolioAssetSelect,
    currentPrice: Prisma.Decimal | null = null
): AssetSummary => {
    const { asset, totalBought, totalBoughtValue, totalSold, totalSoldValue } =
        portfolioAsset;

    const avgEntry = totalBought.gt(0)
        ? totalBoughtValue.div(totalBought)
        : new Prisma.Decimal(0);

    const holdings = totalBought.minus(totalSold);
    const realizedPnl = totalSoldValue.minus(avgEntry.times(totalSold));

    const marketValue =
        currentPrice !== null && holdings.gt(0)
            ? holdings.times(currentPrice).toString()
            : null;

    const unrealizedPnl =
        currentPrice !== null && holdings.gt(0)
            ? holdings.times(currentPrice.minus(avgEntry)).toString()
            : null;

    return {
        asset: toAssetShape(asset),
        holdings: holdings.toString(),
        avgEntry: avgEntry.toString(),
        totalSpent: totalBoughtValue.toString(),
        totalReceived: totalSoldValue.toString(),
        realizedPnl: realizedPnl.toString(),
        unrealizedPnl,
        currentPrice: currentPrice === null ? null : currentPrice.toString(),
        marketValue,
        tradeCount: portfolioAsset.tradeCount,
    };
};

/**
 * Re-derives the price-dependent fields of an already-computed summary from a
 * fresh price, without needing the raw portfolio asset row — holdings/avgEntry
 * are price-independent, so this is enough to keep a live price stream cheap.
 */
export const applyPriceToSummary = (
    summary: AssetSummary,
    currentPrice: Prisma.Decimal
): AssetSummary => {
    const holdings = new Prisma.Decimal(summary.holdings);
    const avgEntry = new Prisma.Decimal(summary.avgEntry);

    const marketValue = holdings.gt(0)
        ? holdings.times(currentPrice).toString()
        : null;

    const unrealizedPnl = holdings.gt(0)
        ? holdings.times(currentPrice.minus(avgEntry)).toString()
        : null;

    return {
        ...summary,
        currentPrice: currentPrice.toString(),
        marketValue,
        unrealizedPnl,
    };
};
