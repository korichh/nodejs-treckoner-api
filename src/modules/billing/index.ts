import { FastifyInstance } from "fastify";
import { createBillingRoutes } from "./billing.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/billing";

export default async function (fastify: FastifyInstance) {
    const billingHandler = fastify.di.resolve("billingHandler");
    createBillingRoutes(fastify, billingHandler);
}