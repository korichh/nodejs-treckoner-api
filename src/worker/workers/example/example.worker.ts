import { Redis } from "ioredis";
import { Job, Worker } from "bullmq";
import { ExampleWorkerJob } from "./example.types.js";
import { logger } from "@/worker/lib/logger/logger.js";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import { sendExampleEmailJob } from "./jobs/send-example-email.job.js";
import { Repositories } from "@/worker/lib/repositories/repositories.js";
import { createExampleQueue } from "@/worker/queues/example/example.queue.js";

const createProcessor = (repositories: Repositories) => async (job: Job) => {
    if (job.name === ExampleWorkerJob.SendExampleEmail) {
        await sendExampleEmailJob(job.data, repositories.portfolio);
    }
};

export const createExampleWorker = async (
    redis: Redis,
    repositories: Repositories
) => {
    const queue = createExampleQueue(redis);

    const worker = new Worker(
        WorkerQueue.Example,
        createProcessor(repositories),
        {
            connection: redis,
            concurrency: 5,
        }
    );

    worker.on("failed", (job, err) => {
        logger.error(
            { jobId: job?.id, name: job?.name, err },
            "Example worker job failed"
        );
    });

    return { queue, worker };
};
