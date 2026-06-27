import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { mapTradeToItem } from "@/lib/domain/trade/trade.mapper.js";
import { NotFoundError, BadRequestError } from "@/lib/errors/errors.js";
import { TradeRepository } from "@/database/repositories/trade/trade.repository.js";
import {
    AssetTypeEnum,
    PortfolioTypeEnum,
    TradeSideEnum,
} from "@prisma/client";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import {
    buildTradesFilter,
    buildTradesOrderBy,
} from "@/lib/domain/trade/trade.filter.js";
import {
    FUTURES_SIDES,
    RECENT_TRADES_LIMIT,
    SPOT_SIDES,
} from "@/lib/domain/trade/trade.const.js";
import {
    computeFuturesSummary,
    computeSpotSummary,
    groupTradesByAsset,
} from "@/lib/domain/trade/trade.utils.js";
import {
    CreateTradeBody,
    CreateTradeResponse,
    DeleteTradeResponse,
    FuturesAssetDetail,
    FuturesAssetSummary,
    GetAssetResponse,
    GetTradeResponse,
    ListAssetsResponse,
    ListTradesQuery,
    ListTradesResponse,
    SpotAssetDetail,
    SpotAssetSummary,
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
};

export const createTradeService = (
    tradeRepository: TradeRepository,
    portfolioRepository: PortfolioRepository
): TradeService => ({
    listTrades: async ({ userId, portfolioId, query }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const { cursor, limit, sort, side, period, assetIds } = query;

        const orderBy = buildTradesOrderBy(sort);
        const where = buildTradesFilter({ side, period, assetIds });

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
        const portfolio = await portfolioRepository.findPortfolioByIdOrFail(
            portfolioId,
            userId
        );

        const sides =
            portfolio.type === PortfolioTypeEnum.Spot
                ? [TradeSideEnum.Buy, TradeSideEnum.Sell]
                : [TradeSideEnum.Long, TradeSideEnum.Short];

        const assets =
            await tradeRepository.findDistinctAssetsByPortfolio(portfolioId);

        return {
            message: localization.trade.filters,
            data: { sides, assets },
        };
    },

    createTrade: async ({ userId, portfolioId, input }) => {
        const portfolio = await portfolioRepository.findPortfolioByIdOrFail(
            portfolioId,
            userId
        );

        const validSides =
            portfolio.type === PortfolioTypeEnum.Spot
                ? SPOT_SIDES
                : FUTURES_SIDES;

        if (!validSides.has(input.side)) {
            throw BadRequestError(localization.trade.sideMismatch);
        }

        const expectedAssetType =
            portfolio.type === PortfolioTypeEnum.Spot
                ? AssetTypeEnum.Spot
                : AssetTypeEnum.Futures;

        if (input.asset.type !== expectedAssetType) {
            throw BadRequestError(localization.trade.assetTypeMismatch);
        }

        const { asset, tagIds, ...tradeData } = input;

        const trade = await tradeRepository.createTrade(portfolioId, asset, {
            ...tradeData,
            tagIds,
        });

        return {
            message: localization.trade.create,
            data: mapTradeToItem(trade),
        };
    },

    updateTrade: async ({ userId, portfolioId, tradeId, input }) => {
        const [portfolio] = await Promise.all([
            portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId),
            tradeRepository.findTradeByIdOrFail(tradeId, portfolioId),
        ]);

        if (input.side) {
            const validSides =
                portfolio.type === PortfolioTypeEnum.Spot
                    ? SPOT_SIDES
                    : FUTURES_SIDES;

            if (!validSides.has(input.side)) {
                throw BadRequestError(localization.trade.sideMismatch);
            }
        }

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
        await Promise.all([
            portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId),
            tradeRepository.findTradeByIdOrFail(tradeId, portfolioId),
        ]);

        await tradeRepository.deleteTrade(tradeId, portfolioId);

        return { message: localization.trade.delete };
    },

    listAssets: async ({ userId, portfolioId }) => {
        const portfolio = await portfolioRepository.findPortfolioByIdOrFail(
            portfolioId,
            userId
        );

        const allTrades =
            await tradeRepository.findAllTradesByPortfolio(portfolioId);

        const grouped = groupTradesByAsset(allTrades);

        if (portfolio.type === PortfolioTypeEnum.Spot) {
            const data: SpotAssetSummary[] = [...grouped.values()].map(
                ({ asset, trades }) => computeSpotSummary(asset, trades)
            );

            return { message: localization.asset.list, data };
        }

        const data: FuturesAssetSummary[] = [...grouped.values()].map(
            ({ asset, trades }) => computeFuturesSummary(asset, trades)
        );

        return { message: localization.asset.list, data };
    },

    getAsset: async ({ userId, portfolioId, assetId }) => {
        const portfolio = await portfolioRepository.findPortfolioByIdOrFail(
            portfolioId,
            userId
        );

        const trades = await tradeRepository.findAllTradesByAsset(
            portfolioId,
            assetId
        );

        if (trades.length === 0) {
            throw NotFoundError(localization.asset.notFound);
        }

        const asset = trades[0].asset;

        const recentTrades = trades
            .slice(-RECENT_TRADES_LIMIT)
            .reverse()
            .map(mapTradeToItem);

        if (portfolio.type === PortfolioTypeEnum.Spot) {
            const summary = computeSpotSummary(asset, trades);

            const data: SpotAssetDetail = {
                ...summary,
                price24hChangePercent: null,
                recentTrades,
            };

            return { message: localization.asset.get, data };
        }

        const summary = computeFuturesSummary(asset, trades);
        const data: FuturesAssetDetail = { ...summary, recentTrades };

        return { message: localization.asset.get, data };
    },

    getTrade: async ({ userId, portfolioId, tradeId }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const trade = await tradeRepository.findTradeByIdOrFail(
            tradeId,
            portfolioId
        );

        return { message: localization.trade.get, data: mapTradeToItem(trade) };
    },
});

addDIResolverName(createTradeService, "tradeService");
