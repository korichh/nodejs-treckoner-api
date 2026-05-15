import { UserService } from "./user.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";

export type UserHandler = {
    getMe: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
};

export const createUserHandler = (userService: UserService): UserHandler => ({
    getMe: async (request, reply) => {
        const data = await userService.getMe({ userInfo: request.userInfo });

        return reply.status(200).send(data);
    },
});

addDIResolverName(createUserHandler, "userHandler");
