import Stripe from "stripe";
import { Redis } from "ioredis";
import { AwilixContainer } from "awilix";
import { Bullmq } from "@/plugins/bullmq.ts";
import { EnvConfig } from "@/plugins/env.js";
import { PrismaClient } from "@prisma/client";
import { Cradle } from "./di-container.type.js";
import { RouteGenericInterface } from "fastify";
import type { MainClient, USDMClient } from "binance";
import { UserInfo } from "@/lib/domain/auth/user-info.types.ts";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import { AssetPriceEvents } from "@/plugins/asset-price-events.ts";
import { AlertStatusEvents } from "@/plugins/alert-status-events.ts";

declare module "fastify" {
    export interface FastifyInstance {
        config: EnvConfig;
        prisma: PrismaClient;
        redis: Redis;
        stripe: Stripe;
        bullmq: Bullmq;
        binance: { spot: MainClient; futures: USDMClient };
        assetPriceEvents: AssetPriceEvents;
        alertStatusEvents: AlertStatusEvents;
        di: AwilixContainer<Cradle>;

        authenticate: <T extends RouteGenericInterface>(
            request: FastifyRequest<T>
        ) => Promise<void>;

        checkAccess: <T extends RouteGenericInterface>(
            request: FastifyRequest<T>
        ) => Promise<void>;

        checkPermission: (options?: {
            role?: PlatformRoleEnum;
            plan?: PaymentPlanEnum;
        }) => <T extends RouteGenericInterface>(
            request: FastifyRequest<T>
        ) => Promise<void>;
    }

    export interface FastifyRequest {
        userInfo: UserInfo;
    }
}
