import { PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { AssetSelect, assetSelectFields } from "./asset.repository.const.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";

export type AssetRepository = BaseRepository<"asset"> & {
    upsertAsset: (data: {
        symbol: string;
        baseAsset: string;
        baseAssetName?: string | null;
        quoteAsset: string;
        status: string;
        isSpotTradingAllowed: boolean;
    }) => Promise<AssetSelect>;

    pruneOrphanedAssets: () => Promise<number>;
};

export const createAssetRepository = (
    prisma: PrismaClient
): AssetRepository => {
    const repository = generateRepository(prisma, "Asset");

    return {
        ...repository,

        upsertAsset: ({
            symbol,
            baseAsset,
            baseAssetName,
            quoteAsset,
            status,
            isSpotTradingAllowed,
        }) =>
            prisma.asset.upsert({
                where: { symbol },
                create: {
                    symbol,
                    baseAsset,
                    baseAssetName,
                    quoteAsset,
                    status,
                    isSpotTradingAllowed,
                },
                update: {},
                select: assetSelectFields,
            }),

        pruneOrphanedAssets: async () => {
            const { count } = await prisma.asset.deleteMany({
                where: { trades: { none: {} } },
            });

            return count;
        },
    };
};

addDIResolverName(createAssetRepository, "assetRepository");
