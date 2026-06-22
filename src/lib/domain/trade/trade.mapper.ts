import { TradeItem } from "@/lib/validation/trade/trade.schema.js";
import { TradeSelect } from "@/database/repositories/trade/trade.repository.const.js";

export const mapTradeToItem = (trade: TradeSelect): TradeItem => ({
    id: trade.id,
    side: trade.side,
    asset: {
        id: trade.asset.id,
        symbol: trade.asset.symbol,
        baseAsset: trade.asset.baseAsset,
        baseAssetName: trade.asset.baseAssetName,
        quoteAsset: trade.asset.quoteAsset,
        type: trade.asset.type,
    },
    price: trade.price.toString(),
    amount: trade.amount.toString(),
    total: trade.price.times(trade.amount).toString(),
    feeRate: trade.feeRate.toString(),
    fee: trade.price.times(trade.amount).times(trade.feeRate).toString(),
    leverage: trade.leverage?.toString() ?? null,
    margin: trade.margin?.toString() ?? null,
    liquidationPrice: trade.liquidationPrice?.toString() ?? null,
    executedAt: trade.executedAt,
    note: trade.note,
    tags: trade.tags.map((tt) => tt.tag),
    createdAt: trade.createdAt,
    updatedAt: trade.updatedAt,
});
