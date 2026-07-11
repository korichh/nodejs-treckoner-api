import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { BinancePriceCacheEntry } from "@/lib/binance/binance.types.js";
import {
    getBinancePriceChannel,
    getSymbolFromBinancePriceChannel,
} from "@/lib/binance/binance.const.js";

export type AssetPriceListener = (entry: BinancePriceCacheEntry) => void;

export type AssetPriceEvents = {
    subscribe: (symbol: string, listener: AssetPriceListener) => void;
    unsubscribe: (symbol: string, listener: AssetPriceListener) => void;
};

const FANOUT_CHUNK_SIZE = 200;

// A popular symbol can have thousands of listeners (one per open SSE
// connection watching it). Running them all in one synchronous forEach
// blocks the event loop for however long that entire batch takes - dispatch
// in chunks with a setImmediate between them instead, so other pending
// requests/connections get a turn rather than queuing behind the whole list.
const dispatchInChunks = (
    listeners: AssetPriceListener[],
    entry: BinancePriceCacheEntry,
    start = 0
): void => {
    const end = Math.min(start + FANOUT_CHUNK_SIZE, listeners.length);

    for (let idx = start; idx < end; idx++) {
        listeners[idx](entry);
    }

    if (end < listeners.length) {
        setImmediate(() => dispatchInChunks(listeners, entry, end));
    }
};

const configureAssetPriceEvents = async (fastify: FastifyInstance) => {
    const subscriber = fastify.redis.duplicate();
    const listenersBySymbol = new Map<string, Set<AssetPriceListener>>();

    subscriber.on("message", (channel: string, message: string) => {
        const symbol = getSymbolFromBinancePriceChannel(channel);
        const listeners = listenersBySymbol.get(symbol);

        if (!listeners) {
            return;
        }

        const entry: BinancePriceCacheEntry = JSON.parse(message);

        // Snapshot into an array so a listener unsubscribing mid-dispatch
        // (a connection closing between chunks) can't mutate the Set we're
        // still iterating over.
        dispatchInChunks(Array.from(listeners), entry);
    });

    const assetPriceEvents: AssetPriceEvents = {
        subscribe: (symbol, listener) => {
            let listeners = listenersBySymbol.get(symbol);

            if (!listeners) {
                listeners = new Set();
                listenersBySymbol.set(symbol, listeners);
                void subscriber.subscribe(getBinancePriceChannel(symbol));
            }

            listeners.add(listener);
        },

        unsubscribe: (symbol, listener) => {
            const listeners = listenersBySymbol.get(symbol);

            if (!listeners) {
                return;
            }

            listeners.delete(listener);

            if (listeners.size === 0) {
                listenersBySymbol.delete(symbol);
                void subscriber.unsubscribe(getBinancePriceChannel(symbol));
            }
        },
    };

    fastify.decorate("assetPriceEvents", assetPriceEvents);

    fastify.addHook("onClose", async () => {
        await subscriber.quit();
    });
};

export default fp(configureAssetPriceEvents, {
    name: FastifyPlugin.AssetPriceEvents,
    dependencies: [FastifyPlugin.Redis],
});
