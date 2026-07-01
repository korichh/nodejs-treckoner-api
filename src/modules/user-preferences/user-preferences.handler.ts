import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserPreferencesService } from "./user-preferences.service.js";
import { UpdatePreferencesBody } from "@/lib/validation/user-preferences/user-preferences.schema.js";

export type UserPreferencesHandler = {
    getPreferences: (
        request: FastifyRequest,
        reply: FastifyReply
    ) => Promise<void>;

    updatePreferences: (
        request: FastifyRequest<{ Body: UpdatePreferencesBody }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createUserPreferencesHandler = (
    userPreferencesService: UserPreferencesService
): UserPreferencesHandler => ({
    getPreferences: async (request, reply) => {
        const data = await userPreferencesService.getPreferences({
            userInfo: request.userInfo,
        });

        return reply.status(200).send(data);
    },

    updatePreferences: async (request, reply) => {
        const data = await userPreferencesService.updatePreferences({
            userInfo: request.userInfo,
            body: request.body,
        });

        return reply.status(200).send(data);
    },
});

addDIResolverName(createUserPreferencesHandler, "userPreferencesHandler");
