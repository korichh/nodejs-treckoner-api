import { Redis } from "ioredis";
import { Prisma } from "@prisma/client";
import { Binance } from "@/plugins/binance.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { mapBinanceSpotSymbol } from "./binance.mapper.js";
import { BinancePriceCacheEntry } from "./binance.types.js";
import {
    AssetSearchResult,
    assetSearchResultListSchema,
} from "@/lib/validation/asset/asset.schema.js";
import {
    BINANCE_CACHE_PREFIX,
    BINANCE_CACHE_TTL_SECONDS,
    BINANCE_PRICE_HASH_KEY,
} from "./binance.const.js";

export type BinanceService = {
    getExchangeSymbols: () => Promise<AssetSearchResult[]>;

    getPrices: (args: {
        symbols: string[];
    }) => Promise<Map<string, Prisma.Decimal>>;

    getPriceEntries: (args: {
        symbols: string[];
    }) => Promise<Map<string, BinancePriceCacheEntry>>;

    getMarketData: (args: { symbol: string }) => Promise<{
        currentPrice: Prisma.Decimal | null;
        price24hChangePercent: string | null;
    }>;
};

export const createBinanceService = (
    binance: Binance,
    redis: Redis
): BinanceService => {
    const fetchExchangeSymbols = async (): Promise<AssetSearchResult[]> => {
        const info = await binance.spot.getExchangeInfo();

        return info.symbols.map(mapBinanceSpotSymbol);
    };

    return {
        getExchangeSymbols: async () => {
            const cached = await redis.get(BINANCE_CACHE_PREFIX);

            if (cached) {
                return assetSearchResultListSchema.parseAsync(
                    JSON.parse(cached)
                );
            }

            const symbols = await fetchExchangeSymbols();

            await redis.setex(
                BINANCE_CACHE_PREFIX,
                BINANCE_CACHE_TTL_SECONDS,
                JSON.stringify(symbols)
            );

            return symbols;
        },

        getPrices: async ({ symbols }) => {
            const map = new Map<string, Prisma.Decimal>();

            if (symbols.length === 0) {
                return map;
            }

            const cached = await redis.hmget(
                BINANCE_PRICE_HASH_KEY,
                ...symbols
            );

            const missingSymbols: string[] = [];

            symbols.forEach((symbol, index) => {
                const raw = cached[index];

                if (!raw) {
                    missingSymbols.push(symbol);

                    return;
                }

                const entry: BinancePriceCacheEntry = JSON.parse(raw);

                map.set(symbol, new Prisma.Decimal(entry.price));
            });

            if (missingSymbols.length === 0) {
                return map;
            }

            try {
                const tickers = await binance.spot.getSymbolPriceTicker({
                    symbols: missingSymbols,
                });

                if (Array.isArray(tickers)) {
                    for (const ticker of tickers) {
                        map.set(
                            ticker.symbol,
                            new Prisma.Decimal(ticker.price)
                        );
                    }
                }
            } catch {
                // Cache miss + REST failure: leave those symbols out of the map.
            }

            return map;
        },

        getPriceEntries: async ({ symbols }) => {
            const map = new Map<string, BinancePriceCacheEntry>();

            if (symbols.length === 0) {
                return map;
            }

            const cached = await redis.hmget(
                BINANCE_PRICE_HASH_KEY,
                ...symbols
            );

            symbols.forEach((symbol, index) => {
                const raw = cached[index];

                if (!raw) {
                    return;
                }

                map.set(symbol, JSON.parse(raw));
            });

            return map;
        },

        getMarketData: async ({ symbol }) => {
            const cached = await redis.hget(BINANCE_PRICE_HASH_KEY, symbol);

            if (cached) {
                const entry: BinancePriceCacheEntry = JSON.parse(cached);

                return {
                    currentPrice: new Prisma.Decimal(entry.price),
                    price24hChangePercent: entry.priceChangePercent,
                };
            }

            try {
                const stats = await binance.spot.get24hrChangeStatistics({
                    symbol,
                    type: "FULL",
                });

                if (
                    !("priceChangePercent" in stats) ||
                    !("lastPrice" in stats)
                ) {
                    return { currentPrice: null, price24hChangePercent: null };
                }

                return {
                    currentPrice: new Prisma.Decimal(stats.lastPrice),
                    price24hChangePercent: stats.priceChangePercent,
                };
            } catch {
                return { currentPrice: null, price24hChangePercent: null };
            }
        },
    };
};

addDIResolverName(createBinanceService, "binanceService");
