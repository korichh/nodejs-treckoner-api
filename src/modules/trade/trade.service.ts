import { TradeSideEnum } from "@prisma/client";
import { NotFoundError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { localization } from "@/lib/localization/localization.js";
import { mapTradeToItem } from "@/lib/domain/trade/trade.mapper.js";
import { computeTradeSummary } from "@/lib/domain/trade/trade.utils.js";
import { RECENT_TRADES_LIMIT } from "@/lib/domain/trade/trade.const.js";
import { TagRepository } from "@/database/repositories/tag/tag.repository.js";
import { TradeRepository } from "@/database/repositories/trade/trade.repository.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import {
    buildTradesFilter,
    buildTradesOrderBy,
} from "@/lib/domain/trade/trade.filter.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import {
    AssetDetail,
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
    portfolioAssetRepository: PortfolioAssetRepository,
    tagRepository: TagRepository,
    binanceService: BinanceService
): TradeService => ({
    listTrades: async ({ userId, portfolioId, query }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const { cursor, limit, sort, side, period, assetIds, tagIds } = query;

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
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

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

        const assets =
            await portfolioAssetRepository.findAssetsByPortfolio(portfolioId);

        const symbols = assets.map((pa) => pa.asset.symbol);

        const priceMap = await binanceService.getPrices({ symbols });

        const data = assets.map((pa) => {
            const currentPrice = priceMap.get(pa.asset.symbol) ?? null;

            return computeTradeSummary(pa, currentPrice);
        });

        return { message: localization.asset.list, data };
    },

    getAsset: async ({ userId, portfolioId, assetId }) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const [asset, recentTrades] = await Promise.all([
            portfolioAssetRepository.findAssetById(portfolioId, assetId),

            tradeRepository.findRecentTradesByAsset(
                portfolioId,
                assetId,
                RECENT_TRADES_LIMIT
            ),
        ]);

        if (!asset) {
            throw NotFoundError(localization.asset.notFound);
        }

        const { currentPrice, price24hChangePercent } =
            await binanceService.getMarketData({
                symbol: asset.asset.symbol,
            });

        const summary = computeTradeSummary(asset, currentPrice);

        const data: AssetDetail = {
            ...summary,
            price24hChangePercent,
            recentTrades: recentTrades.map(mapTradeToItem),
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
