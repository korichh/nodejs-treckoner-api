import { Redis } from "ioredis";
import { Binance } from "@/plugins/binance.js";
import { mapBinanceSpotSymbol } from "./asset.mapper.js";
import {
    BINANCE_CACHE_PREFIX,
    BINANCE_CACHE_TTL_SECONDS,
} from "./asset.const.js";
import {
    AssetSearchResult,
    assetSearchResultListSchema,
} from "@/lib/validation/asset/asset.schema.js";

export const fetchBinanceSymbols = async (
    binance: Binance
): Promise<AssetSearchResult[]> => {
    const info = await binance.spot.getExchangeInfo();

    return info.symbols.map(mapBinanceSpotSymbol);
};

export const getBinanceSymbols = async (
    binance: Binance,
    redis: Redis
): Promise<AssetSearchResult[]> => {
    const cacheKey = `${BINANCE_CACHE_PREFIX}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
        const parsed = await assetSearchResultListSchema.parseAsync(
            JSON.parse(cached)
        );

        return parsed;
    }

    const symbols = await fetchBinanceSymbols(binance);

    await redis.setex(
        cacheKey,
        BINANCE_CACHE_TTL_SECONDS,
        JSON.stringify(symbols)
    );

    return symbols;
};
