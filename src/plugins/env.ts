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

    STRIPE_SECRET_KEY: z.string(),
    STRIPE_WEBHOOK_SECRET: z.string(),
    STRIPE_PRICE_PREMIUM_MONTHLY_ID: z.string(),
    STRIPE_PRICE_PREMIUM_YEARLY_ID: z.string(),
    STRIPE_PRICE_BUSINESS_MONTHLY_ID: z.string(),
    STRIPE_PRICE_BUSINESS_YEARLY_ID: z.string(),

    TELEGRAM_BOT_TOKEN: z.string(),
    TELEGRAM_BOT_USERNAME: z.string(),
    TELEGRAM_WEBHOOK_SECRET: z.string(),
    TELEGRAM_WEBHOOK_URL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envConfigSchema>;

const configureEnv = async (fastify: FastifyInstance) => {
    const config = envConfigSchema.parse(process.env);
    fastify.decorate("config", config);
};

export default fp(configureEnv, {
    name: FastifyPlugin.Env,
});
