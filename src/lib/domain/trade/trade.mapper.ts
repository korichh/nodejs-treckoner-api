import { TradeItem } from "@/lib/validation/trade/trade.schema.js";
import { FEE_RATE_DIVISOR } from "@/lib/domain/trade/trade.const.js";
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
        status: trade.asset.status,
        isSpotTradingAllowed: trade.asset.isSpotTradingAllowed,
    },
    price: trade.price.toString(),
    amount: trade.amount.toString(),
    total: trade.price.times(trade.amount).toString(),
    feeRate: trade.feeRate.toString(),
    fee: trade.price
        .times(trade.amount)
        .times(trade.feeRate)
        .div(FEE_RATE_DIVISOR)
        .toString(),
    executedAt: trade.executedAt,
    note: trade.note,
    tags: trade.tags.map((tt) => tt.tag),
    createdAt: trade.createdAt,
    updatedAt: trade.updatedAt,
});
