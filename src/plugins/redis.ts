import fp from "fastify-plugin";
import { Redis } from "ioredis";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";
import {
    REDIS_RETRY_DELAY_MAX_MS,
    REDIS_RETRY_DELAY_MIN_MS,
} from "@/lib/redis/redis.constants.js";

const configureRedis = async (fastify: FastifyInstance) => {
    const redis = new Redis(fastify.config.REDIS_URL, {
        maxRetriesPerRequest: null,
        retryStrategy(times: number) {
            return Math.max(
                Math.min(Math.exp(times), REDIS_RETRY_DELAY_MAX_MS),
                REDIS_RETRY_DELAY_MIN_MS
            );
        },
    });

    fastify.decorate("redis", redis);

    fastify.addHook("onClose", async (fastify) => {
        await fastify.redis.quit();
    });
};

export default fp(configureRedis, {
    name: FastifyPlugin.Redis,
    dependencies: [FastifyPlugin.Env],
});
