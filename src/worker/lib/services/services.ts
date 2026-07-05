import { WorkerEnvConfig } from "../env/env.js";
import { createEmailService } from "../email/email.service.js";

export const createServices = (config: WorkerEnvConfig) => {
    return {
        email: createEmailService(config),
    };
};

export type Services = ReturnType<typeof createServices>;
