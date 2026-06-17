import { Redis } from "ioredis";
import { JobsOptions, Queue } from "bullmq";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import {
    ExampleJobPayloads,
    ExampleWorkerJob,
} from "@/worker/workers/example/example.types.js";

export const createExampleQueue = (redis: Redis) => {
    const queue = new Queue(WorkerQueue.Example, { connection: redis });

    const addTyped = <TJob extends ExampleWorkerJob>(
        job: TJob,
        payload: ExampleJobPayloads[TJob],
        opts?: JobsOptions
    ) => queue.add(job, payload, opts);

    return Object.assign(queue, { addTyped });
};

export type ExampleQueue = ReturnType<typeof createExampleQueue>;
