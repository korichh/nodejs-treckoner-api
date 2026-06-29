import { SymbolExchangeInfo } from "binance";
import { AssetSearchResult } from "@/lib/validation/asset/asset.schema.js";

export const mapBinanceSpotSymbol = (
    s: SymbolExchangeInfo
): AssetSearchResult => ({
    symbol: s.symbol,
    baseAsset: s.baseAsset,
    baseAssetName: null,
    quoteAsset: s.quoteAsset,
    status: s.status,
    isSpotTradingAllowed: s.isSpotTradingAllowed,
});
