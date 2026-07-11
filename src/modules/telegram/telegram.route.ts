import { FastifyInstance } from "fastify";
import { TelegramHandler } from "./telegram.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import {
    linkTelegramResponseSchema,
    telegramWebhookResponseSchema,
    unlinkTelegramResponseSchema,
} from "@/lib/validation/telegram/telegram.schema.js";

enum TelegramRoutes {
    Link = "/link",
    Webhook = "/webhook",
}

export const createTelegramRoutes = (
    fastify: FastifyInstance,
    telegramHandler: TelegramHandler
) => {
    fastify.post(
        TelegramRoutes.Link,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["telegram"],
                summary: "Generate a Telegram account-linking URL",
                response: { 200: linkTelegramResponseSchema },
            },
        },
        telegramHandler.createLink
    );

    fastify.delete(
        TelegramRoutes.Link,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["telegram"],
                summary: "Disconnect the linked Telegram account",
                response: { 200: unlinkTelegramResponseSchema },
            },
        },
        telegramHandler.unlink
    );

    fastify.post(
        TelegramRoutes.Webhook,
        {
            schema: {
                tags: ["telegram"],
                summary: "Handle Telegram bot webhook updates",
                response: { 200: telegramWebhookResponseSchema },
            },
        },
        telegramHandler.webhook
    );
};
