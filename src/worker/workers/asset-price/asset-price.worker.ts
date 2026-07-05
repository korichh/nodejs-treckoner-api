import { Redis } from "ioredis";
import { Job, Worker } from "bullmq";
import { logger } from "@/worker/lib/logger/logger.js";
import { Queues } from "@/worker/lib/queues/queues.js";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import { AssetPriceWorkerJob } from "./asset-price.types.js";
import { Repositories } from "@/worker/lib/repositories/repositories.js";
import {
    AssetPriceStream,
    createAssetPriceStream,
} from "@/worker/lib/binance/asset-price.stream.js";

const createProcessor = (priceStream: AssetPriceStream) => async (job: Job) => {
    if (job.name === AssetPriceWorkerJob.Subscribe) {
        priceStream.subscribeSymbol(job.data.symbol);
    } else if (job.name === AssetPriceWorkerJob.Unsubscribe) {
        priceStream.unsubscribeSymbol(job.data.symbol);
    }
};

export const createAssetPriceWorker = async (
    redis: Redis,
    repositories: Repositories,
    queues: Queues
) => {
    const priceStream = createAssetPriceStream(redis);

    const symbols = await repositories.asset.findAllSymbols();

    priceStream.subscribeSymbols(symbols);

    const worker = new Worker(
        WorkerQueue.AssetPrice,
        createProcessor(priceStream),
        {
            connection: redis,
            concurrency: 5,
        }
    );

    worker.on("completed", (job) => {
        logger.info(
            { jobId: job.id, name: job.name },
            "Asset price worker job completed"
        );
    });

    worker.on("failed", (job, err) => {
        logger.error(
            { jobId: job?.id, name: job?.name, err },
            "Asset price worker job failed"
        );
    });

    worker.on("closing", () => priceStream.close());

    return { queue: queues.assetPrice, worker };
};
