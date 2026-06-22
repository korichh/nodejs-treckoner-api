import { Redis } from "ioredis";
import { MainClient, USDMClient } from "binance";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { getBinanceSymbols } from "@/lib/domain/asset/asset.utils.js";
import { ASSET_SEARCH_LIMIT } from "@/lib/domain/asset/asset.const.js";
import { mapSelectToSearchResult } from "@/lib/domain/asset/asset.mapper.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import {
    SearchAssetsQuery,
    SearchAssetsResponse,
} from "@/lib/validation/asset/asset.schema.js";

export type AssetService = {
    searchAssets: (query: SearchAssetsQuery) => Promise<SearchAssetsResponse>;
};

export const createAssetService = (
    assetRepository: AssetRepository,
    binance: { spot: MainClient; futures: USDMClient },
    redis: Redis
): AssetService => ({
    searchAssets: async ({ q, type }) => {
        const localResults = await assetRepository.searchByQuery(
            q,
            type,
            ASSET_SEARCH_LIMIT
        );

        if (localResults.length > 0) {
            return {
                message: localization.asset.search,
                data: localResults.map(mapSelectToSearchResult),
            };
        }

        const allSymbols = await getBinanceSymbols(binance, redis, type);
        const qUpper = q.toUpperCase();

        const filtered = allSymbols
            .filter(
                (s) =>
                    s.symbol.startsWith(qUpper) ||
                    s.baseAsset.startsWith(qUpper)
            )
            .slice(0, ASSET_SEARCH_LIMIT);

        return { message: localization.asset.search, data: filtered };
    },
});

addDIResolverName(createAssetService, "assetService");
