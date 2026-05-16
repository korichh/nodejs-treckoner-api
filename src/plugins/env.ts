/* eslint-disable no-magic-numbers */
import fp from "fastify-plugin";
import { z } from "zod";
import { FastifyInstance } from "fastify";
import { FastifyPlugin } from "@/lib/fastify/fastify.constant.js";

const envConfigSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]),
    APPLICATION_SECRET: z.string(),
    HOST: z.string().default("0.0.0.0"),
    PORT: z.coerce.number(),
    DOCS_PASSWORD: z.string().optional(),

    DATABASE_URL: z.string(),
    REDIS_URL: z.string(),
    FRONTEND_URL: z.string(),

    JWT_ACCESS_EXPIRES_IN: z.string(),
    JWT_REFRESH_EXPIRES_IN: z.string(),
    JWT_RESET_PASSWORD_EXPIRES_IN: z.string(),
    JWT_EMAIL_VERIFICATION_EXPIRES_IN: z.string(),

    OTP_EXPIRES_IN: z.string(),
    OTP_MAX_ATTEMPTS: z.coerce.number().default(5),

    SMTP_USER: z.string(),
    SMTP_PASS: z.string(),

    GOOGLE_CLIENT_ID: z.string(),
    GOOGLE_CLIENT_SECRET: z.string(),
});

export type EnvConfig = z.infer<typeof envConfigSchema>;

const configureEnv = async (fastify: FastifyInstance) => {
    const config = envConfigSchema.parse(process.env);
    fastify.decorate("config", config);
};

export default fp(configureEnv, {
    name: FastifyPlugin.Env,
});
