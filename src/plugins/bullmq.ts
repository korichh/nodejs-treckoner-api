import fp from "fastify-plugin";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { createQueues, Queues } from "@/worker/lib/queues/queues.js";

export type Bullmq = Queues;

const configureBullmq = async (fastify: FastifyInstance) => {
    const bullmq = createQueues(fastify.redis);

    fastify.decorate("bullmq", bullmq);

    await Promise.all(
        Object.values(fastify.bullmq).map((queue) => queue.waitUntilReady())
    );

    fastify.addHook("onClose", async (fastify) => {
        await Promise.all(
            Object.values(fastify.bullmq).map((queue) => queue.close())
        );
    });
};

export default fp(configureBullmq, {
    name: FastifyPlugin.Bullmq,
    dependencies: [FastifyPlugin.Redis],
});
