import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendPriceAlertEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendPriceAlertEmail],
    emailService: EmailService
) => {
    await emailService.sendPriceAlertEmail(payload);
};
