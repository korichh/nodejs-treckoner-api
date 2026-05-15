import { FastifyInstance } from "fastify";
import { UserHandler } from "./user.handler.js";
import { getMeResponseSchema } from "@/lib/validation/user/user.schema.js";

enum UserRoutes {
    Me = "/me",
}

export const createUserRoutes = (
    fastify: FastifyInstance,
    userHandler: UserHandler
) => {
    fastify.get(
        UserRoutes.Me,
        {
            preHandler: [fastify.authenticate],
            schema: {
                tags: ["user"],
                summary: "Get me",
                response: {
                    "200": getMeResponseSchema,
                },
            },
        },
        userHandler.getMe
    );
};
