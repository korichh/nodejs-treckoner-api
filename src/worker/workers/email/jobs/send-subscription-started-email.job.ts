import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendSubscriptionStartedEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendSubscriptionStartedEmail],
    emailService: EmailService
) => {
    await emailService.sendSubscriptionStartedEmail(payload);
};
