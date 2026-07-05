import { Redis } from "ioredis";
import { JobsOptions, Queue } from "bullmq";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import {
    AssetPriceJobPayloads,
    AssetPriceWorkerJob,
} from "@/worker/workers/asset-price/asset-price.types.js";

export const createAssetPriceQueue = (redis: Redis) => {
    const queue = new Queue(WorkerQueue.AssetPrice, { connection: redis });

    const addTyped = <TJob extends AssetPriceWorkerJob>(
        job: TJob,
        payload: AssetPriceJobPayloads[TJob],
        opts?: JobsOptions
    ) => queue.add(job, payload, opts);

    return Object.assign(queue, { addTyped });
};

export type AssetPriceQueue = ReturnType<typeof createAssetPriceQueue>;
