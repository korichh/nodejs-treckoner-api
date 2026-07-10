import { FastifyInstance } from "fastify";
import { createAlertRoutes } from "./alert.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/portfolios";

export default async function (fastify: FastifyInstance) {
    const alertHandler = fastify.di.resolve("alertHandler");
    createAlertRoutes(fastify, alertHandler);
}
