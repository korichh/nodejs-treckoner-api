import { MainClient } from "binance";
import { Prisma, TradeSideEnum } from "@prisma/client";
import { AssetSummary } from "@/lib/validation/trade/trade.schema.js";
import { AssetSelect } from "@/database/repositories/asset/asset.repository.const.js";
import { TradeSelect } from "@/database/repositories/trade/trade.repository.const.js";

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
    status: asset.status,
    isSpotTradingAllowed: asset.isSpotTradingAllowed,
});

export const computeTradeSummary = (
    asset: AssetSelect,
    trades: TradeSelect[],
    currentPrice: Prisma.Decimal | null = null
): AssetSummary => {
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
        marketValue,
        tradeCount: trades.length,
    };
};

export const fetchCurrentPrice = async (
    spot: MainClient,
    symbol: string
): Promise<Prisma.Decimal | null> => {
    try {
        const ticker = await spot.getSymbolPriceTicker({ symbol });

        if (Array.isArray(ticker)) {
            return null;
        }

        return new Prisma.Decimal(ticker.price);
    } catch {
        return null;
    }
};

export const fetch24hChangePercent = async (
    spot: MainClient,
    symbol: string
): Promise<string | null> => {
    try {
        const stats = await spot.get24hrChangeStatistics({
            symbol,
            type: "FULL",
        });

        if (!("priceChangePercent" in stats)) {
            return null;
        }

        return stats.priceChangePercent;
    } catch {
        return null;
    }
};
