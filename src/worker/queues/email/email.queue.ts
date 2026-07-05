import { Redis } from "ioredis";
import { JobsOptions, Queue } from "bullmq";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import {
    EmailJobPayloads,
    EmailWorkerJob,
} from "@/worker/workers/email/email.types.js";

export const createEmailQueue = (redis: Redis) => {
    const queue = new Queue(WorkerQueue.Email, { connection: redis });

    const addTyped = <TJob extends EmailWorkerJob>(
        job: TJob,
        payload: EmailJobPayloads[TJob],
        opts?: JobsOptions
    ) => queue.add(job, payload, opts);

    return Object.assign(queue, { addTyped });
};

export type EmailQueue = ReturnType<typeof createEmailQueue>;
