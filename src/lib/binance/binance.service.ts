import { Redis } from "ioredis";
import { Prisma } from "@prisma/client";
import { Binance } from "@/plugins/binance.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { mapBinanceSpotSymbol } from "./binance.mapper.js";
import {
    BINANCE_CACHE_PREFIX,
    BINANCE_CACHE_TTL_SECONDS,
} from "./binance.const.js";
import {
    AssetSearchResult,
    assetSearchResultListSchema,
} from "@/lib/validation/asset/asset.schema.js";

export type BinanceService = {
    getExchangeSymbols: () => Promise<AssetSearchResult[]>;

    getPrices: (args: {
        symbols: string[];
    }) => Promise<Map<string, Prisma.Decimal>>;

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
            try {
                const tickers = await binance.spot.getSymbolPriceTicker({
                    symbols,
                });

                const map = new Map<string, Prisma.Decimal>();

                if (Array.isArray(tickers)) {
                    for (const ticker of tickers) {
                        map.set(
                            ticker.symbol,
                            new Prisma.Decimal(ticker.price)
                        );
                    }
                }

                return map;
            } catch {
                return new Map();
            }
        },

        getMarketData: async ({ symbol }) => {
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
