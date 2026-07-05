import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendResetPasswordEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendResetPasswordEmail],
    emailService: EmailService
) => {
    await emailService.sendResetPasswordEmail(payload);
};
