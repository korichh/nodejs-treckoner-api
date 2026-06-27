import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { AssetTypeEnum, PrismaClient } from "@prisma/client";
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
        type: AssetTypeEnum;
    }) => Promise<AssetSelect>;

    findDistinctByPortfolio: (portfolioId: string) => Promise<AssetSelect[]>;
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
            type,
        }) =>
            prisma.asset.upsert({
                where: { symbol_type: { symbol, type } },
                create: {
                    symbol,
                    baseAsset,
                    baseAssetName,
                    quoteAsset,
                    status,
                    isSpotTradingAllowed,
                    type,
                },
                update: {},
                select: assetSelectFields,
            }),

        findDistinctByPortfolio: async (portfolioId) => {
            const rows = await prisma.trade.findMany({
                where: { portfolioId },
                select: { asset: { select: assetSelectFields } },
                distinct: ["assetId"],
                orderBy: { asset: { symbol: "asc" } },
            });

            return rows.map((r) => r.asset);
        },
    };
};

addDIResolverName(createAssetRepository, "assetRepository");
