import { PortfolioTypeEnum, Prisma, TradeSideEnum } from "@prisma/client";
import { AssetSelect } from "@/database/repositories/asset/asset.repository.const.js";
import { TradeSelect } from "@/database/repositories/trade/trade.repository.const.js";
import {
    FuturesAssetSummary,
    SpotAssetSummary,
} from "@/lib/validation/trade/trade.schema.js";

export const groupTradesByAsset = (
    trades: TradeSelect[]
): Map<string, { asset: AssetSelect; trades: TradeSelect[] }> => {
    const map = new Map<
        string,
        { asset: AssetSelect; trades: TradeSelect[] }
    >();

    for (const trade of trades) {
        const key = trade.asset.id;

        if (!map.has(key)) {
            map.set(key, { asset: trade.asset, trades: [] });
        }

        map.get(key)!.trades.push(trade);
    }

    return map;
};

const toAssetShape = (asset: AssetSelect) => ({
    id: asset.id,
    symbol: asset.symbol,
    baseAsset: asset.baseAsset,
    baseAssetName: asset.baseAssetName,
    quoteAsset: asset.quoteAsset,
    type: asset.type,
});

export const computeSpotSummary = (
    asset: AssetSelect,
    trades: TradeSelect[]
): SpotAssetSummary => {
    let totalBought = new Prisma.Decimal(0);
    let totalBoughtValue = new Prisma.Decimal(0);
    let totalSold = new Prisma.Decimal(0);
    let totalSoldValue = new Prisma.Decimal(0);

    for (const t of trades) {
        const value = t.price.times(t.amount);

        if (t.side === TradeSideEnum.Buy) {
            totalBought = totalBought.plus(t.amount);
            totalBoughtValue = totalBoughtValue.plus(value);
        } else {
            totalSold = totalSold.plus(t.amount);
            totalSoldValue = totalSoldValue.plus(value);
        }
    }

    const avgEntry = totalBought.gt(0)
        ? totalBoughtValue.div(totalBought)
        : new Prisma.Decimal(0);

    const holdings = totalBought.minus(totalSold);
    const realizedPnl = totalSoldValue.minus(avgEntry.times(totalSold));

    return {
        portfolioType: PortfolioTypeEnum.Spot,
        asset: toAssetShape(asset),
        holdings: holdings.toString(),
        avgEntry: avgEntry.toString(),
        totalSpent: totalBoughtValue.toString(),
        totalReceived: totalSoldValue.toString(),
        realizedPnl: realizedPnl.toString(),
        unrealizedPnl: null,
        marketValue: null,
        tradeCount: trades.length,
    };
};

export const computeFuturesSummary = (
    asset: AssetSelect,
    trades: TradeSelect[]
): FuturesAssetSummary => {
    let totalSize = new Prisma.Decimal(0);
    let totalValue = new Prisma.Decimal(0);
    let totalMargin = new Prisma.Decimal(0);
    let lastLeverage = new Prisma.Decimal(0);
    let lastLiqPrice: string | null = null;
    let lastSide = trades[0]?.side ?? TradeSideEnum.Long;

    for (const t of trades) {
        totalSize = totalSize.plus(t.amount);
        totalValue = totalValue.plus(t.price.times(t.amount));

        if (t.margin) {
            totalMargin = totalMargin.plus(t.margin);
        }

        if (t.leverage) {
            lastLeverage = t.leverage;
        }

        if (t.liquidationPrice) {
            lastLiqPrice = t.liquidationPrice.toString();
        }

        lastSide = t.side;
    }

    const entryPrice = totalSize.gt(0)
        ? totalValue.div(totalSize)
        : new Prisma.Decimal(0);

    return {
        portfolioType: PortfolioTypeEnum.Futures,
        asset: toAssetShape(asset),
        side: lastSide,
        leverage: lastLeverage.toString(),
        size: totalSize.toString(),
        entryPrice: entryPrice.toString(),
        liquidationPrice: lastLiqPrice,
        margin: totalMargin.toString(),
        unrealizedPnl: null,
        tradeCount: trades.length,
    };
};
