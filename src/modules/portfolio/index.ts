import { FastifyInstance } from "fastify";
import { createPortfolioRoutes } from "./portfolio.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/portfolios";

export default async function (fastify: FastifyInstance) {
    const portfolioHandler = fastify.di.resolve("portfolioHandler");
    createPortfolioRoutes(fastify, portfolioHandler);
}
