import { AssetService } from "./asset.service.js";
import { FastifyReply, FastifyRequest } from "fastify";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { SearchAssetsQuery } from "@/lib/validation/asset/asset.schema.js";

export type AssetHandler = {
    searchAssets: (
        request: FastifyRequest<{ Querystring: SearchAssetsQuery }>,
        reply: FastifyReply
    ) => Promise<void>;
};

export const createAssetHandler = (
    assetService: AssetService
): AssetHandler => ({
    searchAssets: async (request, reply) => {
        const data = await assetService.searchAssets(request.query);

        reply.send(data);
    },
});

addDIResolverName(createAssetHandler, "assetHandler");
