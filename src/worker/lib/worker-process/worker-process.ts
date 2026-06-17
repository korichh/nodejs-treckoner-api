import { Redis } from "ioredis";
import { Repositories } from "../repositories/repositories.js";
import { createExampleWorker } from "@/worker/workers/example/example.worker.js";
import { createPortfolioWorker } from "@/worker/workers/portfolio/portfolio.worker.js";

export const createWorkerProcess = async (
    redis: Redis,
    repositories: Repositories
) => {
    const workers = await Promise.all([
        createPortfolioWorker(redis, repositories),
        createExampleWorker(redis, repositories),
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
