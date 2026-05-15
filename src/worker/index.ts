import closeWithGrace from "close-with-grace";
import { logger } from "./lib/logger/logger.js";

const main = async () => {
    logger.info("Worker is ready");

    closeWithGrace(
        {
            delay: 500,
            logger,
        },
        async function ({ err, signal }) {
            if (err) {
                logger.error(err, "worker failed with an error");
            }

            logger.info("worker is closing: %s", signal);

            // Close all active connections here
        }
    );
};

main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);

    process.exit(1);
});
