import { FastifyInstance } from "fastify";
import { createUserRoutes } from "./user.route.js";

export const autoPrefix = "/api/users";

export default async function (fastify: FastifyInstance) {
    const userHandler = fastify.di.resolve("userHandler");

    createUserRoutes(fastify, userHandler);
}
