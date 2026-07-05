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

        listeners.forEach((listener) => listener(entry));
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
