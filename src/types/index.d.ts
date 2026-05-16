import { Redis } from "ioredis";
import { FastifyReply } from "fastify";
import { AwilixContainer } from "awilix";
import { EnvConfig } from "@/plugins/env.js";
import { PrismaClient } from "@prisma/client";
import { Cradle } from "./di-container.type.js";
import { UserInfo } from "@/lib/domain/auth/user-info.types.ts";

declare module "fastify" {
    export interface FastifyInstance {
        config: EnvConfig;
        prisma: PrismaClient;
        redis: Redis;
        di: AwilixContainer<Cradle>;

        authenticate: (
            request: FastifyRequest,
            reply: FastifyReply
        ) => Promise<void>;
    }

    export interface FastifyRequest {
        userInfo: UserInfo;
    }
}
