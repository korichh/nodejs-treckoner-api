import { Redis } from "ioredis";
import { JobsOptions, Queue } from "bullmq";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import {
    PortfolioJobPayloads,
    PortfolioWorkerJob,
} from "@/worker/workers/portfolio/portfolio.types.js";

export const createPortfolioQueue = (redis: Redis) => {
    const queue = new Queue(WorkerQueue.Portfolio, { connection: redis });

    const addTyped = <TJob extends PortfolioWorkerJob>(
        job: TJob,
        payload: PortfolioJobPayloads[TJob],
        opts?: JobsOptions
    ) => queue.add(job, payload, opts);

    return Object.assign(queue, { addTyped });
};

export type PortfolioQueue = ReturnType<typeof createPortfolioQueue>;
