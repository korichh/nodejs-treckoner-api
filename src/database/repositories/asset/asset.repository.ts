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

    searchByQuery: (
        q: string,
        type: AssetTypeEnum,
        limit: number
    ) => Promise<AssetSelect[]>;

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

        searchByQuery: (q, type, limit) =>
            prisma.asset.findMany({
                where: {
                    type,
                    OR: [
                        { symbol: { startsWith: q, mode: "insensitive" } },
                        { baseAsset: { startsWith: q, mode: "insensitive" } },
                        {
                            baseAssetName: {
                                startsWith: q,
                                mode: "insensitive",
                            },
                        },
                    ],
                },
                select: assetSelectFields,
                orderBy: { symbol: "asc" },
                take: limit,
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
