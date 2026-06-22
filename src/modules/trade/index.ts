import { FastifyInstance } from "fastify";
import { createTradeRoutes } from "./trade.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/portfolios";

export default async function (fastify: FastifyInstance) {
    const tradeHandler = fastify.di.resolve("tradeHandler");
    createTradeRoutes(fastify, tradeHandler);
}
