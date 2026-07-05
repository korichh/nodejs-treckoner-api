export enum AssetPriceWorkerJob {
    Subscribe = "subscribe",
    Unsubscribe = "unsubscribe",
}

export type AssetPriceJobPayloads = {
    [AssetPriceWorkerJob.Subscribe]: { symbol: string };
    [AssetPriceWorkerJob.Unsubscribe]: { symbol: string };
};
