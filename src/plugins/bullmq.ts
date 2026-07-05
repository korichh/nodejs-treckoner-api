import fp from "fastify-plugin";
import { Redis } from "ioredis";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import { createEmailQueue } from "@/worker/queues/email/email.queue.js";
import { createPortfolioQueue } from "@/worker/queues/portfolio/portfolio.queue.js";

const createBullmq = (redis: Redis) => {
    return {
        portfolioQueue: createPortfolioQueue(redis),
        emailQueue: createEmailQueue(redis),
    };
};

export type Bullmq = ReturnType<typeof createBullmq>;

const configureBullmq = async (fastify: FastifyInstance) => {
    const bullmq = createBullmq(fastify.redis);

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
