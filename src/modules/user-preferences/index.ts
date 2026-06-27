import { FastifyInstance } from "fastify";
import { createUserPreferencesRoutes } from "./user-preferences.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/user-preferences";

export default async function (fastify: FastifyInstance) {
    const userPreferencesHandler = fastify.di.resolve("userPreferencesHandler");
    createUserPreferencesRoutes(fastify, userPreferencesHandler);
}
