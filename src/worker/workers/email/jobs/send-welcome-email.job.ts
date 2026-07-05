import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendWelcomeEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendWelcomeEmail],
    emailService: EmailService
) => {
    await emailService.sendWelcomeEmail(payload);
};
