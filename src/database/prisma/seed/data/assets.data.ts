export type SeedAsset = {
    symbol: string;
    baseAsset: string;
    baseAssetName: string;
    quoteAsset: string;
};

export const SEED_ASSETS: SeedAsset[] = [
    {
        symbol: "BTCUSDT",
        baseAsset: "BTC",
        baseAssetName: "Bitcoin",
        quoteAsset: "USDT",
    },
    {
        symbol: "ETHUSDT",
        baseAsset: "ETH",
        baseAssetName: "Ethereum",
        quoteAsset: "USDT",
    },
    {
        symbol: "SOLUSDT",
        baseAsset: "SOL",
        baseAssetName: "Solana",
        quoteAsset: "USDT",
    },
    {
        symbol: "XRPUSDT",
        baseAsset: "XRP",
        baseAssetName: "XRP",
        quoteAsset: "USDT",
    },
    {
        symbol: "BNBUSDT",
        baseAsset: "BNB",
        baseAssetName: "BNB",
        quoteAsset: "USDT",
    },
    {
        symbol: "DOGEUSDT",
        baseAsset: "DOGE",
        baseAssetName: "Dogecoin",
        quoteAsset: "USDT",
    },
];
