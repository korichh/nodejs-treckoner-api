export const BINANCE_PRICE_HASH_KEY = "binance:prices";
export const BINANCE_PRICE_UPDATES_CHANNEL_PREFIX = "asset-price-updates:";
export const BINANCE_PRICE_FLUSH_INTERVAL_MS = 1000;

export const getBinancePriceChannel = (symbol: string) =>
    `${BINANCE_PRICE_UPDATES_CHANNEL_PREFIX}${symbol}`;

export const getSymbolFromBinancePriceChannel = (channel: string) =>
    channel.slice(BINANCE_PRICE_UPDATES_CHANNEL_PREFIX.length);
