import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UserPreferencesService } from "./user-preferences.service.js";

export type UserPreferencesHandler = {
    getPreferences: (
        request: FastifyRequest,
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
});

addDIResolverName(createUserPreferencesHandler, "userPreferencesHandler");
