import { FastifyInstance } from "fastify";
import { AssetHandler } from "./asset.handler.js";
import { PaymentPlanEnum, PlatformRoleEnum } from "@prisma/client";
import {
    searchAssetsQuerySchema,
    searchAssetsResponseSchema,
} from "@/lib/validation/asset/asset.schema.js";

enum AssetRoutes {
    Search = "/search",
}

export const createAssetRoutes = (
    fastify: FastifyInstance,
    assetHandler: AssetHandler
) => {
    fastify.get(
        AssetRoutes.Search,
        {
            preHandler: [
                fastify.authenticate,
                fastify.checkAccess,
                fastify.checkPermission({
                    role: PlatformRoleEnum.User,
                    plan: PaymentPlanEnum.Free,
                }),
            ],
            schema: {
                tags: ["asset"],
                summary: "Search assets",
                querystring: searchAssetsQuerySchema,
                response: { 200: searchAssetsResponseSchema },
            },
        },
        assetHandler.searchAssets
    );
};
