import { z } from "zod";

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]),
    DATABASE_URL: z.string(),
    REDIS_URL: z.string(),
});

export const getEnv = () => envSchema.parse(process.env);
