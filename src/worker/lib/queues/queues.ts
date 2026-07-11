import { Redis } from "ioredis";
import { createEmailQueue } from "@/worker/queues/email/email.queue.js";
import { createTelegramQueue } from "@/worker/queues/telegram/telegram.queue.js";
import { createPortfolioQueue } from "@/worker/queues/portfolio/portfolio.queue.js";
import { createAssetPriceQueue } from "@/worker/queues/asset-price/asset-price.queue.js";

export const createQueues = (redis: Redis) => {
    return {
        email: createEmailQueue(redis),
        telegram: createTelegramQueue(redis),
        portfolio: createPortfolioQueue(redis),
        assetPrice: createAssetPriceQueue(redis),
    };
};

export type Queues = ReturnType<typeof createQueues>;
