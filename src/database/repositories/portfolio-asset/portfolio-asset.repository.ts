import { Prisma, PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    AssetSelect,
    assetSelectFields,
} from "@/database/repositories/asset/asset.repository.const.js";
import {
    PortfolioAssetSelect,
    PortfolioAssetDelta,
    portfolioAssetSelectFields,
} from "./portfolio-asset.repository.const.js";

export type PortfolioAssetRepository = BaseRepository<"portfolioAsset"> & {
    applyDelta: (
        tx: Prisma.TransactionClient,
        portfolioId: string,
        assetId: string,
        delta: PortfolioAssetDelta
    ) => Promise<void>;

    pruneIfEmpty: (
        tx: Prisma.TransactionClient,
        portfolioId: string,
        assetId: string
    ) => Promise<void>;

    findAssetsByPortfolio: (
        portfolioId: string
    ) => Promise<PortfolioAssetSelect[]>;

    findAssetById: (
        portfolioId: string,
        assetId: string
    ) => Promise<PortfolioAssetSelect | null>;

    findDistinctByPortfolio: (portfolioId: string) => Promise<AssetSelect[]>;
};

export const createPortfolioAssetRepository = (
    prisma: PrismaClient
): PortfolioAssetRepository => {
    const repository = generateRepository(prisma, "PortfolioAsset");

    return {
        ...repository,

        applyDelta: async (tx, portfolioId, assetId, delta) => {
            await tx.portfolioAsset.upsert({
                where: { portfolioId_assetId: { portfolioId, assetId } },
                create: {
                    portfolioId,
                    assetId,
                    totalBought: delta.totalBought,
                    totalBoughtValue: delta.totalBoughtValue,
                    totalSold: delta.totalSold,
                    totalSoldValue: delta.totalSoldValue,
                    tradeCount: delta.tradeCount,
                },
                update: {
                    totalBought: { increment: delta.totalBought },
                    totalBoughtValue: { increment: delta.totalBoughtValue },
                    totalSold: { increment: delta.totalSold },
                    totalSoldValue: { increment: delta.totalSoldValue },
                    tradeCount: { increment: delta.tradeCount },
                },
            });
        },

        pruneIfEmpty: async (tx, portfolioId, assetId) => {
            await tx.portfolioAsset.deleteMany({
                where: { portfolioId, assetId, tradeCount: 0 },
            });
        },

        findAssetsByPortfolio: (portfolioId) =>
            prisma.portfolioAsset.findMany({
                where: { portfolioId },
                select: portfolioAssetSelectFields,
                orderBy: { asset: { symbol: "asc" } },
            }),

        findAssetById: (portfolioId, assetId) =>
            prisma.portfolioAsset.findUnique({
                where: { portfolioId_assetId: { portfolioId, assetId } },
                select: portfolioAssetSelectFields,
            }),

        findDistinctByPortfolio: async (portfolioId) => {
            const rows = await prisma.portfolioAsset.findMany({
                where: { portfolioId },
                select: { asset: { select: assetSelectFields } },
                orderBy: { asset: { symbol: "asc" } },
            });

            return rows.map((r) => r.asset);
        },
    };
};

addDIResolverName(createPortfolioAssetRepository, "portfolioAssetRepository");
