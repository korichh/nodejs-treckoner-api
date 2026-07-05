import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendOtpEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendOtpEmail],
    emailService: EmailService
) => {
    await emailService.sendOtpEmail(payload);
};
