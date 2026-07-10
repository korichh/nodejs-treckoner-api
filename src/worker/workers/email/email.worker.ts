import { Redis } from "ioredis";
import { Job, Worker } from "bullmq";
import { EmailWorkerJob } from "./email.types.js";
import { logger } from "@/worker/lib/logger/logger.js";
import { Queues } from "@/worker/lib/queues/queues.js";
import { WorkerQueue } from "@/worker/types/worker.types.js";
import { Services } from "@/worker/lib/services/services.js";
import { sendOtpEmailJob } from "./jobs/send-otp-email.job.js";
import { sendWelcomeEmailJob } from "./jobs/send-welcome-email.job.js";
import { sendPriceAlertEmailJob } from "./jobs/send-price-alert-email.job.js";
import { sendTrialEndingEmailJob } from "./jobs/send-trial-ending-email.job.js";
import { sendPaymentFailedEmailJob } from "./jobs/send-payment-failed-email.job.js";
import { sendResetPasswordEmailJob } from "./jobs/send-reset-password-email.job.js";
import { sendSubscriptionStartedEmailJob } from "./jobs/send-subscription-started-email.job.js";
import { sendSubscriptionCancelledEmailJob } from "./jobs/send-subscription-cancelled-email.job.js";

const createProcessor = (services: Services) => async (job: Job) => {
    if (job.name === EmailWorkerJob.SendResetPasswordEmail) {
        await sendResetPasswordEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendOtpEmail) {
        await sendOtpEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendWelcomeEmail) {
        await sendWelcomeEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendSubscriptionStartedEmail) {
        await sendSubscriptionStartedEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendTrialEndingEmail) {
        await sendTrialEndingEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendPaymentFailedEmail) {
        await sendPaymentFailedEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendSubscriptionCancelledEmail) {
        await sendSubscriptionCancelledEmailJob(job.data, services.email);
    } else if (job.name === EmailWorkerJob.SendPriceAlertEmail) {
        await sendPriceAlertEmailJob(job.data, services.email);
    }
};

export const createEmailWorker = async (
    redis: Redis,
    services: Services,
    queues: Queues
) => {
    const worker = new Worker(WorkerQueue.Email, createProcessor(services), {
        connection: redis,
        concurrency: 5,
    });

    worker.on("completed", (job) => {
        logger.info(
            { jobId: job.id, name: job.name },
            "Email worker job completed"
        );
    });

    worker.on("failed", (job, err) => {
        logger.error(
            { jobId: job?.id, name: job?.name, err },
            "Email worker job failed"
        );
    });

    return { queue: queues.email, worker };
};
