import closeWithGrace from "close-with-grace";
import { getEnv } from "./lib/env/env.js";
import { logger } from "./lib/logger/logger.js";
import { createRedis } from "./lib/redis/redis.js";
import { createPrisma } from "./lib/prisma/prisma.js";
import { createQueues } from "./lib/queues/queues.js";
import { createServices } from "./lib/services/services.js";
import { createAlertChecker } from "./lib/alert/alert-checker.js";
import { createRepositories } from "./lib/repositories/repositories.js";
import { createWorkerProcess } from "./lib/worker-process/worker-process.js";

const main = async () => {
    const env = getEnv();
    const redis = createRedis(env.REDIS_URL);
    const prisma = createPrisma(env.DATABASE_URL);
    const repositories = createRepositories(prisma);
    const services = createServices(env);
    const queues = createQueues(redis);

    const workerProcess = await createWorkerProcess(
        redis,
        repositories,
        services,
        queues
    );

    const alertChecker = createAlertChecker(redis, repositories, queues);

    await redis.ping();
    await prisma.$connect();
    await workerProcess.wait();

    logger.info("Worker is ready");

    closeWithGrace({ delay: 500, logger }, async function ({ err, signal }) {
        if (err) {
            logger.error(err, "worker failed with an error");
        }

        logger.info("worker is closing: %s", signal);

        await alertChecker.close();
        await workerProcess.close();
        await redis.quit();
        await prisma.$disconnect();
    });
};

main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);

    process.exit(1);
});
