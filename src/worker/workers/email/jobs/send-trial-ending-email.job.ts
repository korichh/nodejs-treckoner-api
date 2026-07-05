import { EmailService } from "@/worker/lib/email/email.service.js";
import { EmailJobPayloads, EmailWorkerJob } from "../email.types.js";

export const sendTrialEndingEmailJob = async (
    payload: EmailJobPayloads[EmailWorkerJob.SendTrialEndingEmail],
    emailService: EmailService
) => {
    await emailService.sendTrialEndingEmail(payload);
};
