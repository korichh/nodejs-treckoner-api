import { Prisma, PrismaClient } from "@prisma/client";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { AssetUpsert } from "@/lib/validation/trade/trade.schema.js";
import { TradeSelect, tradeSelectFields } from "./trade.repository.const.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import {
    AssetSelect,
    assetSelectFields,
} from "../asset/asset.repository.const.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";

type TradeCreateData = Pick<
    Prisma.TradeUncheckedCreateInput,
    | "side"
    | "price"
    | "amount"
    | "feeRate"
    | "executedAt"
    | "note"
    | "leverage"
    | "margin"
    | "liquidationPrice"
> & { tagIds: string[] };

type TradeUpdateData = Pick<
    Prisma.TradeUncheckedUpdateInput,
    | "side"
    | "price"
    | "amount"
    | "feeRate"
    | "executedAt"
    | "note"
    | "leverage"
    | "margin"
    | "liquidationPrice"
> & { tagIds?: string[] };

export type TradeRepository = BaseRepository<"trade"> & {
    findTradesByPortfolio: (
        portfolioId: string,
        params: {
            cursor?: string;
            limit: number;
            orderBy: Prisma.TradeOrderByWithRelationInput;
            where?: Prisma.TradeWhereInput;
        }
    ) => Promise<{ items: TradeSelect[]; nextCursor: string | null }>;

    countTradesByPortfolio: (
        portfolioId: string,
        where?: Prisma.TradeWhereInput
    ) => Promise<number>;

    findTradeById: (
        tradeId: string,
        portfolioId: string
    ) => Promise<TradeSelect | null>;

    findTradeByIdOrFail: (
        tradeId: string,
        portfolioId: string
    ) => Promise<TradeSelect>;

    createTrade: (
        portfolioId: string,
        assetData: AssetUpsert,
        data: TradeCreateData
    ) => Promise<TradeSelect>;

    updateTrade: (
        tradeId: string,
        portfolioId: string,
        data: TradeUpdateData
    ) => Promise<TradeSelect>;

    deleteTrade: (tradeId: string, portfolioId: string) => Promise<void>;

    findAllTradesByPortfolio: (portfolioId: string) => Promise<TradeSelect[]>;

    findAllTradesByAsset: (
        portfolioId: string,
        assetId: string
    ) => Promise<TradeSelect[]>;

    findDistinctAssetsByPortfolio: (
        portfolioId: string
    ) => Promise<AssetSelect[]>;
};

export const createTradeRepository = (
    prisma: PrismaClient
): TradeRepository => {
    const repository = generateRepository(prisma, "Trade");

    return {
        ...repository,

        findTradesByPortfolio: async (
            portfolioId,
            { cursor, limit, orderBy, where = {} }
        ) => {
            const rows = await prisma.trade.findMany({
                where: { portfolioId, ...where },
                select: tradeSelectFields,
                orderBy,
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        countTradesByPortfolio: (portfolioId, where = {}) =>
            prisma.trade.count({ where: { portfolioId, ...where } }),

        findTradeById: (tradeId, portfolioId) =>
            prisma.trade.findFirst({
                where: { id: tradeId, portfolioId },
                select: tradeSelectFields,
            }),

        findTradeByIdOrFail: async (tradeId, portfolioId) => {
            const trade = await prisma.trade.findFirst({
                where: { id: tradeId, portfolioId },
                select: tradeSelectFields,
            });

            if (!trade) {
                throw NotFoundError(localization.trade.notFound);
            }

            return trade;
        },

        createTrade: async (portfolioId, assetData, data) => {
            const { tagIds, ...tradeData } = data;

            return prisma.$transaction(async (tx) => {
                const asset = await tx.asset.upsert({
                    where: {
                        symbol_type: {
                            symbol: assetData.symbol,
                            type: assetData.type,
                        },
                    },
                    create: {
                        symbol: assetData.symbol,
                        baseAsset: assetData.baseAsset,
                        baseAssetName: assetData.baseAssetName ?? null,
                        quoteAsset: assetData.quoteAsset,
                        status: assetData.status,
                        isSpotTradingAllowed: assetData.isSpotTradingAllowed,
                        type: assetData.type,
                    },
                    update: {},
                    select: { id: true },
                });

                return tx.trade.create({
                    data: {
                        ...tradeData,
                        portfolioId,
                        assetId: asset.id,
                        tags:
                            tagIds.length > 0
                                ? { create: tagIds.map((tagId) => ({ tagId })) }
                                : undefined,
                    },
                    select: tradeSelectFields,
                });
            });
        },

        updateTrade: (tradeId, portfolioId, data) => {
            const { tagIds, ...rest } = data;

            return prisma.trade.update({
                where: { id: tradeId, portfolioId },
                data: {
                    ...rest,
                    ...(tagIds !== undefined && {
                        tags: {
                            deleteMany: {},
                            create: tagIds.map((tagId) => ({ tagId })),
                        },
                    }),
                },
                select: tradeSelectFields,
            });
        },

        deleteTrade: async (tradeId, portfolioId) => {
            await prisma.trade.delete({ where: { id: tradeId, portfolioId } });
        },

        findAllTradesByPortfolio: (portfolioId) =>
            prisma.trade.findMany({
                where: { portfolioId },
                select: tradeSelectFields,
                orderBy: { executedAt: "asc" },
            }),

        findAllTradesByAsset: (portfolioId, assetId) =>
            prisma.trade.findMany({
                where: { portfolioId, assetId },
                select: tradeSelectFields,
                orderBy: { executedAt: "asc" },
            }),

        findDistinctAssetsByPortfolio: async (portfolioId) => {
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

addDIResolverName(createTradeRepository, "tradeRepository");
