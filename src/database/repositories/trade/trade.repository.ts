import { Prisma, PrismaClient } from "@prisma/client";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { SortEnum } from "@/lib/validation/shared.schema.js";
import { localization } from "@/lib/localization/localization.js";
import { AssetUpsert } from "@/lib/validation/trade/trade.schema.js";
import { buildTradesOrderBy } from "@/lib/domain/trade/trade.filter.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import { combineDeltas, tradeToDelta } from "@/lib/domain/trade/trade.utils.js";
import {
    AssetSelect,
    assetSelectFields,
} from "../asset/asset.repository.const.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import {
    tradeDeltaSelectFields,
    TradeSelect,
    tradeSelectFields,
} from "./trade.repository.const.js";

type TradeCreateData = Pick<
    Prisma.TradeUncheckedCreateInput,
    "side" | "price" | "amount" | "feeRate" | "executedAt" | "note"
> & { tagIds: string[] };

type TradeUpdateData = Pick<
    Prisma.TradeUncheckedUpdateInput,
    "side" | "price" | "amount" | "feeRate" | "executedAt" | "note"
> & { tagIds?: string[] };

export type TradeRepository = BaseRepository<"trade"> & {
    findTradesByPortfolio: (
        portfolioId: string,
        params: {
            cursor?: string;
            limit: number;
            orderBy: Prisma.TradeOrderByWithRelationInput[];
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

    findRecentTradesByAsset: (
        portfolioId: string,
        assetId: string,
        limit: number
    ) => Promise<TradeSelect[]>;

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

    findDistinctAssetsByPortfolio: (
        portfolioId: string
    ) => Promise<AssetSelect[]>;
};

export const createTradeRepository = (
    prisma: PrismaClient,
    portfolioAssetRepository: PortfolioAssetRepository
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

        findRecentTradesByAsset: (portfolioId, assetId, limit) =>
            prisma.trade.findMany({
                where: { portfolioId, assetId },
                select: tradeSelectFields,
                orderBy: buildTradesOrderBy(SortEnum.Newest),
                take: limit,
            }),

        createTrade: async (portfolioId, assetData, data) => {
            const { tagIds, ...tradeData } = data;

            return prisma.$transaction(async (tx) => {
                const asset = await tx.asset.upsert({
                    where: { symbol: assetData.symbol },
                    create: {
                        symbol: assetData.symbol,
                        baseAsset: assetData.baseAsset,
                        baseAssetName: assetData.baseAssetName ?? null,
                        quoteAsset: assetData.quoteAsset,
                        status: assetData.status,
                        isSpotTradingAllowed: assetData.isSpotTradingAllowed,
                    },
                    update: {},
                    select: { id: true },
                });

                const trade = await tx.trade.create({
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

                const delta = tradeToDelta(trade, 1);

                await portfolioAssetRepository.applyDelta(
                    tx,
                    portfolioId,
                    asset.id,
                    delta
                );

                return trade;
            });
        },

        updateTrade: async (tradeId, portfolioId, data) => {
            const { tagIds, ...restData } = data;

            return prisma.$transaction(async (tx) => {
                const existing = await tx.trade.findFirstOrThrow({
                    where: { id: tradeId, portfolioId },
                    select: tradeDeltaSelectFields,
                });

                const trade = await tx.trade.update({
                    where: { id: tradeId, portfolioId },
                    data: {
                        ...restData,
                        ...(tagIds?.length && {
                            tags: {
                                deleteMany: {},
                                create: tagIds.map((tagId) => ({ tagId })),
                            },
                        }),
                    },
                    select: tradeSelectFields,
                });

                const removeDelta = tradeToDelta(existing, -1);
                const addDelta = tradeToDelta(trade, 1);
                const combinedDelta = combineDeltas(addDelta, removeDelta);

                await portfolioAssetRepository.applyDelta(
                    tx,
                    portfolioId,
                    existing.assetId,
                    combinedDelta
                );

                return trade;
            });
        },

        deleteTrade: async (tradeId, portfolioId) => {
            await prisma.$transaction(async (tx) => {
                const trade = await tx.trade.findFirstOrThrow({
                    where: { id: tradeId, portfolioId },
                    select: tradeDeltaSelectFields,
                });

                await tx.trade.delete({ where: { id: tradeId, portfolioId } });

                const delta = tradeToDelta(trade, -1);

                await portfolioAssetRepository.applyDelta(
                    tx,
                    portfolioId,
                    trade.assetId,
                    delta
                );

                await portfolioAssetRepository.pruneIfEmpty(
                    tx,
                    portfolioId,
                    trade.assetId
                );

                const remainingTrades = await tx.trade.count({
                    where: { assetId: trade.assetId },
                });

                if (remainingTrades === 0) {
                    await tx.asset.delete({ where: { id: trade.assetId } });
                }
            });
        },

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
