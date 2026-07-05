import { Bullmq } from "@/plugins/bullmq.js";
import { Prisma, TradeSideEnum } from "@prisma/client";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { localization } from "@/lib/localization/localization.js";
import { mapTradeToItem } from "@/lib/domain/trade/trade.mapper.js";
import { RECENT_TRADES_LIMIT } from "@/lib/domain/trade/trade.const.js";
import { TagRepository } from "@/database/repositories/tag/tag.repository.js";
import { TradeRepository } from "@/database/repositories/trade/trade.repository.js";
import { AssetPriceWorkerJob } from "@/worker/workers/asset-price/asset-price.types.js";
import {
    AssetPriceEvents,
    AssetPriceListener,
} from "@/plugins/asset-price-events.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import {
    applyPriceToSummary,
    computeTradeSummary,
} from "@/lib/domain/trade/trade.utils.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import {
    buildAssetsFilter,
    buildTradesFilter,
    buildTradesOrderBy,
} from "@/lib/domain/trade/trade.filter.js";
import {
    AssetDetail,
    AssetSummary,
    CreateTradeBody,
    CreateTradeResponse,
    DeleteTradeResponse,
    GetAssetResponse,
    GetTradeResponse,
    ListAssetsQuery,
    ListAssetsResponse,
    ListTradesQuery,
    ListTradesResponse,
    TradeFiltersResponse,
    UpdateTradeBody,
    UpdateTradeResponse,
} from "@/lib/validation/trade/trade.schema.js";

export type TradeService = {
    listTrades: (args: {
        userId: string;
        portfolioId: string;
        query: ListTradesQuery;
    }) => Promise<ListTradesResponse>;

    getTradeFilters: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<TradeFiltersResponse>;

    createTrade: (args: {
        userId: string;
        portfolioId: string;
        input: CreateTradeBody;
    }) => Promise<CreateTradeResponse>;

    updateTrade: (args: {
        userId: string;
        portfolioId: string;
        tradeId: string;
        input: UpdateTradeBody;
    }) => Promise<UpdateTradeResponse>;

    deleteTrade: (args: {
        userId: string;
        portfolioId: string;
        tradeId: string;
    }) => Promise<DeleteTradeResponse>;

    listAssets: (args: {
        userId: string;
        portfolioId: string;
        query: ListAssetsQuery;
    }) => Promise<ListAssetsResponse>;

    getAsset: (args: {
        userId: string;
        portfolioId: string;
        assetId: string;
    }) => Promise<GetAssetResponse>;

    getTrade: (args: {
        userId: string;
        portfolioId: string;
        tradeId: string;
    }) => Promise<GetTradeResponse>;

    listAssetsStream: (args: {
        userId: string;
        portfolioId: string;
        query: ListAssetsQuery;
        onUpdate: (data: AssetSummary) => void;
    }) => Promise<ListAssetsResponse & { unsubscribe: () => void }>;

    getAssetStream: (args: {
        userId: string;
        portfolioId: string;
        assetId: string;
        onUpdate: (data: AssetDetail) => void;
    }) => Promise<GetAssetResponse & { unsubscribe: () => void }>;
};

export const createTradeService = (
    tradeRepository: TradeRepository,
    portfolioRepository: PortfolioRepository,
    portfolioAssetRepository: PortfolioAssetRepository,
    tagRepository: TagRepository,
    binanceService: BinanceService,
    bullmq: Bullmq,
    assetPriceEvents: AssetPriceEvents
): TradeService => {
    const fetchAssetsList = async (
        portfolioId: string,
        query: ListAssetsQuery
    ): Promise<{
        items: AssetSummary[];
        total: number;
        nextCursor: string | null;
    }> => {
        const { cursor, limit, search } = query;
        const where = buildAssetsFilter({ search });

        const [{ items: rows, nextCursor }, total] = await Promise.all([
            portfolioAssetRepository.findAssetsByPortfolio(portfolioId, {
                cursor,
                limit,
                where,
            }),

            portfolioAssetRepository.countAssetsByPortfolio(portfolioId, where),
        ]);

        const symbols = rows.map((row) => row.asset.symbol);
        const priceMap = await binanceService.getPrices({ symbols });

        const items = rows.map((row) =>
            computeTradeSummary(row, priceMap.get(row.asset.symbol) ?? null)
        );

        return { items, total, nextCursor };
    };

    const fetchAssetDetail = async (
        portfolioId: string,
        assetId: string
    ): Promise<AssetDetail> => {
        const [row, recentTrades] = await Promise.all([
            portfolioAssetRepository.findAssetById(portfolioId, assetId),

            tradeRepository.findRecentTradesByAsset(
                portfolioId,
                assetId,
                RECENT_TRADES_LIMIT
            ),
        ]);

        if (!row) {
            throw NotFoundError(localization.asset.notFound);
        }

        const { currentPrice, price24hChangePercent } =
            await binanceService.getMarketData({ symbol: row.asset.symbol });

        return {
            ...computeTradeSummary(row, currentPrice),
            price24hChangePercent,
            recentTrades: recentTrades.map(mapTradeToItem),
        };
    };

    const subscribeToPrice = (
        symbol: string,
        onTick: AssetPriceListener
    ): (() => void) => {
        assetPriceEvents.subscribe(symbol, onTick);

        return () => assetPriceEvents.unsubscribe(symbol, onTick);
    };

    return {
        listTrades: async ({ userId, portfolioId, query }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const { cursor, limit, sort, side, period, assetIds, tagIds } =
                query;

            const orderBy = buildTradesOrderBy(sort);
            const where = buildTradesFilter({ side, period, assetIds, tagIds });

            const [{ items, nextCursor }, total] = await Promise.all([
                tradeRepository.findTradesByPortfolio(portfolioId, {
                    cursor,
                    limit,
                    orderBy,
                    where,
                }),

                tradeRepository.countTradesByPortfolio(portfolioId, where),
            ]);

            return {
                message: localization.trade.list,
                data: { items: items.map(mapTradeToItem), total, nextCursor },
            };
        },

        getTradeFilters: async ({ userId, portfolioId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const [assets, tags] = await Promise.all([
                portfolioAssetRepository.findDistinctByPortfolio(portfolioId),
                tagRepository.findDistinctByPortfolio(portfolioId),
            ]);

            return {
                message: localization.trade.filters,
                data: {
                    sides: Object.values(TradeSideEnum),
                    assets,
                    tags,
                },
            };
        },

        createTrade: async ({ userId, portfolioId, input }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const { asset, tagIds, ...tradeData } = input;

            const trade = await tradeRepository.createTrade(
                portfolioId,
                asset,
                {
                    ...tradeData,
                    tagIds,
                }
            );

            await bullmq.assetPrice.addTyped(AssetPriceWorkerJob.Subscribe, {
                symbol: asset.symbol,
            });

            return {
                message: localization.trade.create,
                data: mapTradeToItem(trade),
            };
        },

        updateTrade: async ({ userId, portfolioId, tradeId, input }) => {
            await Promise.all([
                portfolioRepository.findPortfolioByIdOrFail(
                    portfolioId,
                    userId
                ),
                tradeRepository.findTradeByIdOrFail(tradeId, portfolioId),
            ]);

            const trade = await tradeRepository.updateTrade(
                tradeId,
                portfolioId,
                input
            );

            return {
                message: localization.trade.update,
                data: mapTradeToItem(trade),
            };
        },

        deleteTrade: async ({ userId, portfolioId, tradeId }) => {
            const [, trade] = await Promise.all([
                portfolioRepository.findPortfolioByIdOrFail(
                    portfolioId,
                    userId
                ),
                tradeRepository.findTradeByIdOrFail(tradeId, portfolioId),
            ]);

            const { assetDeleted } = await tradeRepository.deleteTrade(
                tradeId,
                portfolioId
            );

            if (assetDeleted) {
                await bullmq.assetPrice.addTyped(
                    AssetPriceWorkerJob.Unsubscribe,
                    {
                        symbol: trade.asset.symbol,
                    }
                );
            }

            return { message: localization.trade.delete };
        },

        listAssets: async ({ userId, portfolioId, query }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAssetsList(portfolioId, query);

            return { message: localization.asset.list, data };
        },

        getAsset: async ({ userId, portfolioId, assetId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAssetDetail(portfolioId, assetId);

            return { message: localization.asset.get, data };
        },

        getTrade: async ({ userId, portfolioId, tradeId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const trade = await tradeRepository.findTradeByIdOrFail(
                tradeId,
                portfolioId
            );

            return {
                message: localization.trade.get,
                data: mapTradeToItem(trade),
            };
        },

        listAssetsStream: async ({ userId, portfolioId, query, onUpdate }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAssetsList(portfolioId, query);

            const unsubscribes = data.items.map((assetSummary) =>
                subscribeToPrice(assetSummary.asset.symbol, (entry) => {
                    onUpdate(
                        applyPriceToSummary(
                            assetSummary,
                            new Prisma.Decimal(entry.price)
                        )
                    );
                })
            );

            return {
                message: localization.asset.list,
                data,
                unsubscribe: () =>
                    unsubscribes.forEach((unsubscribe: () => void) =>
                        unsubscribe()
                    ),
            };
        },

        getAssetStream: async ({ userId, portfolioId, assetId, onUpdate }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAssetDetail(portfolioId, assetId);

            const unsubscribe = subscribeToPrice(data.asset.symbol, (entry) => {
                onUpdate({
                    ...applyPriceToSummary(
                        data,
                        new Prisma.Decimal(entry.price)
                    ),
                    price24hChangePercent: entry.priceChangePercent,
                    recentTrades: data.recentTrades,
                });
            });

            return { message: localization.asset.get, data, unsubscribe };
        },
    };
};

addDIResolverName(createTradeService, "tradeService");
