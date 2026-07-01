import { FastifyInstance } from "fastify";
import { UserPreferencesHandler } from "./user-preferences.handler.js";
import {
    getUserPreferencesResponseSchema,
    updatePreferencesBodySchema,
    updatePreferencesResponseSchema,
} from "@/lib/validation/user-preferences/user-preferences.schema.js";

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
                response: { "200": getUserPreferencesResponseSchema },
            },
        },
        userPreferencesHandler.getPreferences
    );

    fastify.patch(
        UserPreferencesRoutes.Root,
        {
            preHandler: [fastify.authenticate],
            schema: {
                tags: ["user-preferences"],
                summary: "Update current user preferences",
                body: updatePreferencesBodySchema,
                response: { "200": updatePreferencesResponseSchema },
            },
        },
        userPreferencesHandler.updatePreferences
    );
};
