import { FastifyReply, FastifyRequest } from "fastify";
import { TelegramService } from "./telegram.service.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { TelegramUpdate } from "@/lib/domain/telegram/telegram.types.js";

export type TelegramHandler = {
    createLink: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

    unlink: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;

    webhook: (
        request: FastifyRequest<{ Body: TelegramUpdate }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createTelegramHandler = (
    telegramService: TelegramService
): TelegramHandler => ({
    createLink: async (request, reply) => {
        const data = await telegramService.createLink({
            userId: request.userInfo.id,
        });

        reply.send(data);
    },

    unlink: async (request, reply) => {
        const data = await telegramService.unlink({
            userId: request.userInfo.id,
        });

        reply.send(data);
    },

    webhook: async (request, reply) => {
        const data = await telegramService.handleWebhook({
            headers: request.headers,
            body: request.body,
        });

        reply.send(data);
    },
});

addDIResolverName(createTelegramHandler, "telegramHandler");
