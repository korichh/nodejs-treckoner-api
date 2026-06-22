import { AssetTypeEnum } from "@prisma/client";
import { FuturesSymbolExchangeInfo, SymbolExchangeInfo } from "binance";
import { AssetSearchResult } from "@/lib/validation/asset/asset.schema.js";
import { AssetSelect } from "@/database/repositories/asset/asset.repository.const.js";

export const mapSelectToSearchResult = (
    asset: AssetSelect
): AssetSearchResult => ({
    symbol: asset.symbol,
    baseAsset: asset.baseAsset,
    baseAssetName: asset.baseAssetName ?? null,
    quoteAsset: asset.quoteAsset,
    status: asset.status,
    isSpotTradingAllowed: asset.isSpotTradingAllowed,
    type: asset.type,
});

export const mapBinanceSpotSymbol = (
    s: SymbolExchangeInfo
): AssetSearchResult => ({
    symbol: s.symbol,
    baseAsset: s.baseAsset,
    baseAssetName: null,
    quoteAsset: s.quoteAsset,
    status: s.status,
    isSpotTradingAllowed: s.isSpotTradingAllowed,
    type: AssetTypeEnum.Spot,
});

export const mapBinanceFuturesSymbol = (
    s: FuturesSymbolExchangeInfo
): AssetSearchResult => ({
    symbol: s.symbol,
    baseAsset: s.baseAsset,
    baseAssetName: null,
    quoteAsset: s.quoteAsset,
    status: s.status,
    isSpotTradingAllowed: false,
    type: AssetTypeEnum.Futures,
});
