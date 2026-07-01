import { UserService } from "./user.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { UpdateMeBody } from "@/lib/validation/user/user.schema.js";

export type UserHandler = {
    getMe: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    updateMe: (
        request: FastifyRequest<{ Body: UpdateMeBody }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createUserHandler = (userService: UserService): UserHandler => ({
    getMe: async (request, reply) => {
        const data = await userService.getMe({ userInfo: request.userInfo });

        return reply.status(200).send(data);
    },

    updateMe: async (request, reply) => {
        const data = await userService.updateMe({
            userInfo: request.userInfo,
            input: request.body,
        });

        return reply.status(200).send(data);
    },
});

addDIResolverName(createUserHandler, "userHandler");
