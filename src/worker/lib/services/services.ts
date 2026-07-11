import { WorkerEnvConfig } from "../env/env.js";
import { createEmailService } from "../email/email.service.js";
import { createTelegramService } from "../telegram/telegram.service.js";

export const createServices = (config: WorkerEnvConfig) => {
    return {
        email: createEmailService(config),
        telegram: createTelegramService(config),
    };
};

export type Services = ReturnType<typeof createServices>;
