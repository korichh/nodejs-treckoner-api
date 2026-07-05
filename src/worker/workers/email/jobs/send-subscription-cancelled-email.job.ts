import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendSubscriptionCancelledEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendSubscriptionCancelledEmail],
    emailService: EmailService
) => {
    await emailService.sendSubscriptionCancelledEmail(payload);
};
