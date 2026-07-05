/* eslint-disable no-magic-numbers */
export const BINANCE_CACHE_PREFIX = "asset:binance";
export const BINANCE_CACHE_TTL_SECONDS = 24 * 60 * 60; // 1 day

export const BINANCE_PRICE_HASH_KEY = "binance:prices";
export const BINANCE_PRICE_UPDATES_CHANNEL_PREFIX = "asset-price-updates:";

export const getBinancePriceChannel = (symbol: string) =>
    `${BINANCE_PRICE_UPDATES_CHANNEL_PREFIX}${symbol}`;

export const getSymbolFromBinancePriceChannel = (channel: string) =>
    channel.slice(BINANCE_PRICE_UPDATES_CHANNEL_PREFIX.length);
