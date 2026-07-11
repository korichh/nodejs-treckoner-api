import { Redis } from "ioredis";
import { Job, Worker } from "bullmq";
import { logger } from "@/worker/lib/logger/logger.js";
import { Queues } from "@/worker/lib/queues/queues.js";
import { TelegramWorkerJob } from "./telegram.types.js";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import { Services } from "@/worker/lib/services/services.js";
import { sendPriceAlertTelegramJob } from "./jobs/send-price-alert-telegram.job.js";

const createProcessor = (services: Services) => async (job: Job) => {
    if (job.name === TelegramWorkerJob.SendPriceAlertTelegram) {
        await sendPriceAlertTelegramJob(job.data, services.telegram);
    }
};

export const createTelegramWorker = async (
    redis: Redis,
    services: Services,
    queues: Queues
) => {
    const worker = new Worker(WorkerQueue.Telegram, createProcessor(services), {
        connection: redis,
        concurrency: 5,
    });

    worker.on("completed", (job) => {
        logger.info(
            { jobId: job.id, name: job.name },
            "Telegram worker job completed"
        );
    });

    worker.on("failed", (job, err) => {
        logger.error(
            { jobId: job?.id, name: job?.name, err },
            "Telegram worker job failed"
        );
    });

    return { queue: queues.telegram, worker };
};
