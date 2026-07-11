import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]),
    DATABASE_URL: z.string(),
    REDIS_URL: z.string(),

    SMTP_USER: z.string(),
    SMTP_PASS: z.string(),
    JWT_RESET_PASSWORD_EXPIRES_IN: z.string(),
    OTP_EXPIRES_IN: z.string(),

    TELEGRAM_BOT_TOKEN: z.string(),
});

export type WorkerEnvConfig = z.infer<typeof envSchema>;

export const getEnv = () => envSchema.parse(process.env);
