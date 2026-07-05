import { Redis } from "ioredis";
import { WebsocketClient } from "binance";
import { logger } from "@/worker/lib/logger/logger.js";
import { BinancePriceCacheEntry } from "./binance.types.js";
import {
    BINANCE_PRICE_FLUSH_INTERVAL_MS,
    BINANCE_PRICE_HASH_KEY,
    getBinancePriceChannel,
} from "./binance.const.js";

const SPOT_WS_KEY = "main";

type LatestTick = {
    price: string;
    priceChangePercent: string;
};

const toTopic = (symbol: string) => `${symbol.toLowerCase()}@ticker`;

export const createAssetPriceStream = (redis: Redis) => {
    const latestTicks = new Map<string, LatestTick>();
    const lastFlushedPrices = new Map<string, string>();

    const wsClient = new WebsocketClient({ beautify: true });

    wsClient.on("formattedMessage", (data) => {
        const tickers = Array.isArray(data) ? data : [data];

        for (const ticker of tickers) {
            if (
                !ticker ||
                typeof ticker !== "object" ||
                !("eventType" in ticker) ||
                ticker.eventType !== "24hrTicker"
            ) {
                continue;
            }

            latestTicks.set(ticker.symbol, {
                price: String(ticker.currentClose),
                priceChangePercent: String(ticker.priceChangePercent),
            });
        }
    });

    wsClient.on("exception", (err: unknown) => {
        logger.error({ err }, "Asset price websocket error");
    });

    const flush = async () => {
        const updatedAt = new Date().toISOString();

        for (const [symbol, tick] of latestTicks) {
            if (lastFlushedPrices.get(symbol) === tick.price) {
                continue;
            }

            const entry: BinancePriceCacheEntry = { ...tick, updatedAt };
            const payload = JSON.stringify(entry);

            await redis.hset(BINANCE_PRICE_HASH_KEY, symbol, payload);
            await redis.publish(getBinancePriceChannel(symbol), payload);

            lastFlushedPrices.set(symbol, tick.price);
        }
    };

    const flushInterval = setInterval(() => {
        flush().catch((err) => {
            logger.error({ err }, "Asset price flush failed");
        });
    }, BINANCE_PRICE_FLUSH_INTERVAL_MS);

    return {
        subscribeSymbols: (symbols: string[]) => {
            if (symbols.length === 0) {
                return;
            }

            wsClient.subscribe(symbols.map(toTopic), SPOT_WS_KEY);
        },

        subscribeSymbol: (symbol: string) => {
            wsClient.subscribe(toTopic(symbol), SPOT_WS_KEY);
        },

        unsubscribeSymbol: (symbol: string) => {
            wsClient.unsubscribe(toTopic(symbol), SPOT_WS_KEY);
            latestTicks.delete(symbol);
            lastFlushedPrices.delete(symbol);
        },

        close: () => {
            clearInterval(flushInterval);
            wsClient.closeAll();
        },
    };
};

export type AssetPriceStream = ReturnType<typeof createAssetPriceStream>;
