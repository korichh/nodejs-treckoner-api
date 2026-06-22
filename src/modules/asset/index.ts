import { FastifyInstance } from "fastify";
import { createAssetRoutes } from "./asset.route.js";

// Define the endpoint prefix by providing autoPrefix module property.
export const autoPrefix = "/api/assets";

export default async function (fastify: FastifyInstance) {
    const assetHandler = fastify.di.resolve("assetHandler");
    createAssetRoutes(fastify, assetHandler);
}
