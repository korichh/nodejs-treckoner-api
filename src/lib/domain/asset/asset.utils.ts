import { Redis } from "ioredis";
import { AssetTypeEnum } from "@prisma/client";
import { MainClient, USDMClient } from "binance";
import {
    mapBinanceFuturesSymbol,
    mapBinanceSpotSymbol,
} from "./asset.mapper.js";
import {
    BINANCE_CACHE_PREFIX,
    BINANCE_CACHE_TTL_SECONDS,
} from "./asset.const.js";
import {
    AssetSearchResult,
    assetSearchResultListSchema,
} from "@/lib/validation/asset/asset.schema.js";

export const fetchBinanceSymbols = async (
    binance: { spot: MainClient; futures: USDMClient },
    type: AssetTypeEnum
): Promise<AssetSearchResult[]> => {
    if (type === AssetTypeEnum.Spot) {
        const info = await binance.spot.getExchangeInfo();

        return info.symbols.map(mapBinanceSpotSymbol);
    }

    const info = await binance.futures.getExchangeInfo();

    return info.symbols.map(mapBinanceFuturesSymbol);
};

export const getBinanceSymbols = async (
    binance: { spot: MainClient; futures: USDMClient },
    redis: Redis,
    type: AssetTypeEnum
): Promise<AssetSearchResult[]> => {
    const cacheKey = `${BINANCE_CACHE_PREFIX}:${type}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
        const parsed = await assetSearchResultListSchema.parseAsync(
            JSON.parse(cached)
        );

        return parsed;
    }

    const symbols = await fetchBinanceSymbols(binance, type);

    await redis.setex(
        cacheKey,
        BINANCE_CACHE_TTL_SECONDS,
        JSON.stringify(symbols)
    );

    return symbols;
};
