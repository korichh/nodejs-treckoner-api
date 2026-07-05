import { Redis } from "ioredis";
import { Services } from "../services/services.js";
import { Repositories } from "../repositories/repositories.js";
import { createEmailWorker } from "@/worker/workers/email/email.worker.js";
import { createPortfolioWorker } from "@/worker/workers/portfolio/portfolio.worker.js";

export const createWorkerProcess = async (
    redis: Redis,
    repositories: Repositories,
    services: Services
) => {
    const workers = await Promise.all([
        createPortfolioWorker(redis, repositories),
        createEmailWorker(redis, services),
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
