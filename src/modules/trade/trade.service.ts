import { TradeSideEnum } from "@prisma/client";
import { Binance } from "@/plugins/binance.js";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { localization } from "@/lib/localization/localization.js";
import { mapTradeToItem } from "@/lib/domain/trade/trade.mapper.js";
import { RECENT_TRADES_LIMIT } from "@/lib/domain/trade/trade.const.js";
import { TradeRepository } from "@/database/repositories/trade/trade.repository.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import {
    buildTradesFilter,
    buildTradesOrderBy,
} from "@/lib/domain/trade/trade.filter.js";
import {
    computeTradeSummary,
    fetch24hChangePercent,
    fetchCurrentPrice,
    groupTradesByAsset,
} from "@/lib/domain/trade/trade.utils.js";
import {
    AssetDetail,
    AssetSummary,
    CreateTradeBody,
    CreateTradeResponse,
    DeleteTradeResponse,
    GetAssetResponse,
    GetTradeResponse,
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
    portfolioRepository: PortfolioRepository,
    binance: Binance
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
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const assets =
            await tradeRepository.findDistinctAssetsByPortfolio(portfolioId);

        return {
            message: localization.trade.filters,
            data: {
                sides: Object.values(TradeSideEnum),
                assets,
            },
        };
    },

    createTrade: async ({ userId, portfolioId, input }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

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
        await Promise.all([
            portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId),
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
        await Promise.all([
            portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId),
            tradeRepository.findTradeByIdOrFail(tradeId, portfolioId),
        ]);

        await tradeRepository.deleteTrade(tradeId, portfolioId);

        return { message: localization.trade.delete };
    },

    listAssets: async ({ userId, portfolioId }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const allTrades =
            await tradeRepository.findAllTradesByPortfolio(portfolioId);

        const grouped = groupTradesByAsset(allTrades);

        const data: AssetSummary[] = await Promise.all(
            [...grouped.values()].map(async ({ asset, trades }) => {
                const currentPrice = await fetchCurrentPrice(
                    binance.spot,
                    asset.symbol
                );

                return computeTradeSummary(asset, trades, currentPrice);
            })
        );

        return { message: localization.asset.list, data };
    },

    getAsset: async ({ userId, portfolioId, assetId }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const trades = await tradeRepository.findAllTradesByAsset(
            portfolioId,
            assetId
        );

        if (trades.length === 0) {
            throw NotFoundError(localization.asset.notFound);
        }

        const asset = trades[0].asset;

        const [currentPrice, price24hChangePercent] = await Promise.all([
            fetchCurrentPrice(binance.spot, asset.symbol),
            fetch24hChangePercent(binance.spot, asset.symbol),
        ]);

        const recentTrades = trades
            .slice(-RECENT_TRADES_LIMIT)
            .reverse()
            .map(mapTradeToItem);

        const summary = computeTradeSummary(asset, trades, currentPrice);

        const data: AssetDetail = {
            ...summary,
            price24hChangePercent,
            recentTrades,
        };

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
