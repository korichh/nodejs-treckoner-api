import { FastifyInstance } from "fastify";
import { UserPreferencesHandler } from "./user-preferences.handler.js";
import { getUserPreferencesResponseSchema } from "@/lib/validation/user-preferences/user-preferences.schema.js";

enum UserPreferencesRoutes {
    Root = "/",
}

export const createUserPreferencesRoutes = (
    fastify: FastifyInstance,
    userPreferencesHandler: UserPreferencesHandler
) => {
    fastify.get(
        UserPreferencesRoutes.Root,
        {
            preHandler: [fastify.authenticate],
            schema: {
                tags: ["user-preferences"],
                summary: "Get current user preferences",
                response: {
                    "200": getUserPreferencesResponseSchema,
                },
            },
        },
        userPreferencesHandler.getPreferences
    );
};
