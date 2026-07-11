import { Redis } from "ioredis";
import { JobsOptions, Queue } from "bullmq";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import {
    TelegramJobPayloads,
    TelegramWorkerJob,
} from "@/worker/workers/telegram/telegram.types.js";

export const createTelegramQueue = (redis: Redis) => {
    const queue = new Queue(WorkerQueue.Telegram, { connection: redis });

    const addTyped = <TJob extends TelegramWorkerJob>(
        job: TJob,
        payload: TelegramJobPayloads[TJob],
        opts?: JobsOptions
    ) => queue.add(job, payload, opts);

    return Object.assign(queue, { addTyped });
};

export type TelegramQueue = ReturnType<typeof createTelegramQueue>;
