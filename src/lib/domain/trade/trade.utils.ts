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
    trades: TradeSelect[]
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

    return {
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
