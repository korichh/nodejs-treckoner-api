import { Redis } from "ioredis";
import {
    REDIS_RETRY_DELAY_MAX_MS,
    REDIS_RETRY_DELAY_MIN_MS,
} from "@/lib/redis/redis.const.js";

export const createRedis = (redisUrl: string) => {
    return new Redis(redisUrl, {
        maxRetriesPerRequest: null,
        retryStrategy: (times) =>
            Math.max(
                Math.min(Math.exp(times), REDIS_RETRY_DELAY_MAX_MS),
                REDIS_RETRY_DELAY_MIN_MS
            ),
    });
};
