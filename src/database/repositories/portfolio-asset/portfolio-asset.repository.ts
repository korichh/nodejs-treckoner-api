import { Prisma, PrismaClient } from "@prisma/client";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";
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
        portfolioId: string,
        params: {
            cursor?: string;
            limit: number;
            where?: Prisma.PortfolioAssetWhereInput;
        }
    ) => Promise<{ items: PortfolioAssetSelect[]; nextCursor: string | null }>;

    countAssetsByPortfolio: (
        portfolioId: string,
        where?: Prisma.PortfolioAssetWhereInput
    ) => Promise<number>;

    findAssetById: (
        portfolioId: string,
        assetId: string
    ) => Promise<PortfolioAssetSelect | null>;

    findDistinctByPortfolio: (portfolioId: string) => Promise<AssetSelect[]>;

    /**
     * All asset rows across a set of portfolios, unpaginated - for dashboard
     * aggregation across multiple portfolios at once.
     */
    findAssetsByPortfolios: (
        portfolioIds: string[]
    ) => Promise<PortfolioAssetSelect[]>;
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

        findAssetsByPortfolio: async (
            portfolioId,
            { cursor, limit, where = {} }
        ) => {
            const rows = await prisma.portfolioAsset.findMany({
                where: { portfolioId, ...where },
                select: portfolioAssetSelectFields,
                orderBy: [{ asset: { symbol: "asc" } }, { id: "asc" }],
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        countAssetsByPortfolio: (portfolioId, where = {}) =>
            prisma.portfolioAsset.count({ where: { portfolioId, ...where } }),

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

        findAssetsByPortfolios: (portfolioIds) =>
            prisma.portfolioAsset.findMany({
                where: { portfolioId: { in: portfolioIds } },
                select: portfolioAssetSelectFields,
            }),
    };
};

addDIResolverName(createPortfolioAssetRepository, "portfolioAssetRepository");
