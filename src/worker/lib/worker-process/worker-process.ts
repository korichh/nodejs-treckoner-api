import { Redis } from "ioredis";
import { Queues } from "../queues/queues.js";
import { Services } from "../services/services.js";
import { Repositories } from "../repositories/repositories.js";
import { createEmailWorker } from "@/worker/workers/email/email.worker.js";
import { createTelegramWorker } from "@/worker/workers/telegram/telegram.worker.js";
import { createPortfolioWorker } from "@/worker/workers/portfolio/portfolio.worker.js";
import { createAssetPriceWorker } from "@/worker/workers/asset-price/asset-price.worker.js";

export const createWorkerProcess = async (
    redis: Redis,
    repositories: Repositories,
    services: Services,
    queues: Queues
) => {
    const workers = await Promise.all([
        createPortfolioWorker(redis, repositories, queues),
        createEmailWorker(redis, services, queues),
        createTelegramWorker(redis, services, queues),
        createAssetPriceWorker(redis, repositories, queues),
    ]);

    return {
        wait: async () => {
            await Promise.all(
                workers.flatMap(({ worker, queue }) => [
                    queue.waitUntilReady(),
                    worker.waitUntilReady(),
                ])
            );
        },

        close: async () => {
            await Promise.all(
                workers.flatMap(({ worker, queue }) => [
                    worker.close(),
                    queue.close(),
                ])
            );
        },
    };
};
