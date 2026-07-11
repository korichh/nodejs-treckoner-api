import { FastifyInstance } from "fastify";
import { createTelegramRoutes } from "./telegram.route.js";

export const autoPrefix = "/api/telegram";

export default async function (fastify: FastifyInstance) {
    const telegramHandler = fastify.di.resolve("telegramHandler");
    createTelegramRoutes(fastify, telegramHandler);
}
