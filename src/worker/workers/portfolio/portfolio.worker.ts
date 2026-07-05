import { Redis } from "ioredis";
import { Job, Worker } from "bullmq";
import { logger } from "@/worker/lib/logger/logger.js";
import { Queues } from "@/worker/lib/queues/queues.js";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import { purgePortfoliosJob } from "./jobs/purge-portfolios.job.js";
import { Repositories } from "@/worker/lib/repositories/repositories.js";
import { PortfolioQueue } from "@/worker/queues/portfolio/portfolio.queue.js";
import {
    PortfolioWorkerJob,
    PortfolioWorkerScheduler,
} from "./portfolio.types.js";

const registerSchedulers = async (queue: PortfolioQueue) => {
    await queue.upsertJobScheduler(
        PortfolioWorkerScheduler.PortfolioPurgeDaily,
        { pattern: "0 0 * * *", tz: "UTC" },
        {
            name: PortfolioWorkerJob.PurgeExpiredPortfolios,
            opts: {
                attempts: 3,
                backoff: { type: "exponential", delay: 5000 },
            },
        }
    );
};

const createProcessor =
    (repositories: Repositories, queues: Queues) => async (job: Job) => {
        if (job.name === PortfolioWorkerJob.PurgeExpiredPortfolios) {
            await purgePortfoliosJob(
                repositories.portfolio,
                repositories.asset,
                queues.assetPrice
            );
        }
    };

export const createPortfolioWorker = async (
    redis: Redis,
    repositories: Repositories,
    queues: Queues
) => {
    await registerSchedulers(queues.portfolio);

    const worker = new Worker(
        WorkerQueue.Portfolio,
        createProcessor(repositories, queues),
        {
            connection: redis,
            concurrency: 5,
        }
    );

    worker.on("completed", (job) => {
        logger.info(
            { jobId: job.id, name: job.name },
            "Portfolio worker job completed"
        );
    });

    worker.on("failed", (job, err) => {
        logger.error(
            { jobId: job?.id, name: job?.name, err },
            "Portfolio worker job failed"
        );
    });

    return { queue: queues.portfolio, worker };
};
