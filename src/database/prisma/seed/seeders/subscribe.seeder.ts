/* eslint-disable no-console */
import { Redis } from "ioredis";
import { AssetPriceWorkerJob } from "@/worker/workers/asset-price/asset-price.types.js";
import { createAssetPriceQueue } from "@/worker/queues/asset-price/asset-price.queue.js";

// Mirrors the Subscribe job the real create-trade/create-alert flows
// enqueue - tells the already-running worker to start streaming these
// symbols' live prices, no worker restart needed.
export const seedPriceSubscriptions = async (
    redisUrl: string,
    symbols: string[]
): Promise<void> => {
    const redis = new Redis(redisUrl, { maxRetriesPerRequest: null });
    const assetPriceQueue = createAssetPriceQueue(redis);

    for (const symbol of symbols) {
        await assetPriceQueue.addTyped(AssetPriceWorkerJob.Subscribe, {
            symbol,
        });
    }

    await assetPriceQueue.close();
    await redis.quit();

    console.log(`Enqueued Subscribe jobs for: ${symbols.join(", ")}`);
};
