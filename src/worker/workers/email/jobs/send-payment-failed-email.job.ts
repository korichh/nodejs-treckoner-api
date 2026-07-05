import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendPaymentFailedEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendPaymentFailedEmail],
    emailService: EmailService
) => {
    await emailService.sendPaymentFailedEmail(payload);
};
