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

    pruneOrphanedAssets: () => Promise<string[]>;

    findAllSymbols: () => Promise<string[]>;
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
            const orphaned = await prisma.asset.findMany({
                where: { trades: { none: {} } },
                select: { id: true, symbol: true },
            });

            if (orphaned.length === 0) {
                return [];
            }

            await prisma.asset.deleteMany({
                where: { id: { in: orphaned.map((asset) => asset.id) } },
            });

            return orphaned.map((asset) => asset.symbol);
        },

        findAllSymbols: async () => {
            const assets = await prisma.asset.findMany({
                select: { symbol: true },
            });

            return assets.map((asset) => asset.symbol);
        },
    };
};

addDIResolverName(createAssetRepository, "assetRepository");
