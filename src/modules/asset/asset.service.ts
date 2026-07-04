import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { ASSET_SEARCH_LIMIT } from "@/lib/domain/asset/asset.const.js";
import {
    SearchAssetsQuery,
    SearchAssetsResponse,
} from "@/lib/validation/asset/asset.schema.js";

export type AssetService = {
    searchAssets: (query: SearchAssetsQuery) => Promise<SearchAssetsResponse>;
};

export const createAssetService = (
    binanceService: BinanceService
): AssetService => ({
    searchAssets: async ({ q }) => {
        const allSymbols = await binanceService.getExchangeSymbols();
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
