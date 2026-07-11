import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { localization } from "@/lib/localization/localization.js";
import { NotFoundError, BadRequestError } from "@/lib/errors/errors.js";
import { buildPortfoliosFilter } from "@/lib/domain/portfolio/portfolio.filter.js";
import {
    AssetPriceEvents,
    AssetPriceListener,
} from "@/plugins/asset-price-events.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import {
    buildDashboardSummary,
    computePortfolioTotals,
} from "@/lib/domain/portfolio/portfolio.utils.js";
import {
    ClearSelectedPortfolioResponse,
    CreatePortfolioBody,
    CreatePortfolioResponse,
    DashboardSummary,
    DeletePortfolioResponse,
    GetDashboardSummaryResponse,
    GetPortfolioOverviewResponse,
    GetPortfolioResponse,
    GetSelectedPortfolioResponse,
    ListDeletedPortfoliosQuery,
    ListDeletedPortfoliosResponse,
    ListPortfoliosQuery,
    ListPortfoliosResponse,
    PortfolioValueSummary,
    RestorePortfolioResponse,
    SelectPortfolioResponse,
    UpdatePortfolioBody,
    UpdatePortfolioResponse,
} from "@/lib/validation/portfolio/portfolio.schema.js";

export type PortfolioService = {
    listPortfolios: (args: {
        userId: string;
        query: ListPortfoliosQuery;
    }) => Promise<ListPortfoliosResponse>;

    getPortfolio: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<GetPortfolioResponse>;

    createPortfolio: (args: {
        userId: string;
        input: CreatePortfolioBody;
    }) => Promise<CreatePortfolioResponse>;

    updatePortfolio: (args: {
        userId: string;
        portfolioId: string;
        input: UpdatePortfolioBody;
    }) => Promise<UpdatePortfolioResponse>;

    deletePortfolio: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<DeletePortfolioResponse>;

    listDeletedPortfolios: (args: {
        userId: string;
        query: ListDeletedPortfoliosQuery;
    }) => Promise<ListDeletedPortfoliosResponse>;

    restorePortfolio: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<RestorePortfolioResponse>;

    getSelectedPortfolio: (args: {
        userId: string;
    }) => Promise<GetSelectedPortfolioResponse>;

    clearSelectedPortfolio: (args: {
        userId: string;
    }) => Promise<ClearSelectedPortfolioResponse>;

    selectPortfolio: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<SelectPortfolioResponse>;

    getDashboardSummary: (args: {
        userId: string;
    }) => Promise<GetDashboardSummaryResponse>;

    getDashboardSummaryStream: (args: {
        userId: string;
        onUpdate: (data: DashboardSummary) => void;
    }) => Promise<GetDashboardSummaryResponse & { unsubscribe: () => void }>;

    getPortfolioOverview: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<GetPortfolioOverviewResponse>;

    getPortfolioOverviewStream: (args: {
        userId: string;
        portfolioId: string;
        onUpdate: (data: PortfolioValueSummary) => void;
    }) => Promise<GetPortfolioOverviewResponse & { unsubscribe: () => void }>;
};

export const createPortfolioService = (
    portfolioRepository: PortfolioRepository,
    portfolioAssetRepository: PortfolioAssetRepository,
    binanceService: BinanceService,
    assetPriceEvents: AssetPriceEvents
): PortfolioService => {
    const subscribeToPrice = (
        symbol: string,
        onTick: AssetPriceListener
    ): (() => void) => {
        assetPriceEvents.subscribe(symbol, onTick);

        return () => assetPriceEvents.unsubscribe(symbol, onTick);
    };

    const fetchDashboardData = async (userId: string) => {
        const portfolios =
            await portfolioRepository.findAllActiveByUser(userId);

        if (portfolios.length === 0) {
            return { portfolios, assetRows: [], priceEntries: new Map() };
        }

        const assetRows = await portfolioAssetRepository.findAssetsByPortfolios(
            portfolios.map((portfolio) => portfolio.id)
        );

        const symbols = [...new Set(assetRows.map((row) => row.asset.symbol))];
        const priceEntries = await binanceService.getPriceEntries({ symbols });

        return { portfolios, assetRows, priceEntries };
    };

    const fetchPortfolioOverviewData = async (
        userId: string,
        portfolioId: string
    ) => {
        await portfolioRepository.findPortfolioByIdOrFail(portfolioId, userId);

        const assetRows = await portfolioAssetRepository.findAssetsByPortfolios(
            [portfolioId]
        );

        const symbols = [...new Set(assetRows.map((row) => row.asset.symbol))];
        const priceEntries = await binanceService.getPriceEntries({ symbols });

        return { assetRows, priceEntries };
    };

    return {
        listPortfolios: async ({ userId, query }) => {
            const { cursor, limit, ...filterArgs } = query;
            const where = buildPortfoliosFilter(filterArgs);

            const [{ items, nextCursor }, total] = await Promise.all([
                portfolioRepository.findPortfoliosByUser(userId, {
                    cursor,
                    limit,
                    where,
                }),
                portfolioRepository.countActiveByUser(userId),
            ]);

            return {
                message: localization.portfolio.list,
                data: { items, total, nextCursor },
            };
        },

        getPortfolio: async ({ userId, portfolioId }) => {
            const portfolio = await portfolioRepository.findPortfolioById(
                portfolioId,
                userId
            );

            if (!portfolio) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            return { message: localization.portfolio.get, data: portfolio };
        },

        createPortfolio: async ({ userId, input }) => {
            const portfolio = await portfolioRepository.createPortfolio(
                userId,
                input
            );

            return { message: localization.portfolio.create, data: portfolio };
        },

        updatePortfolio: async ({ userId, portfolioId, input }) => {
            const existing = await portfolioRepository.findPortfolioById(
                portfolioId,
                userId
            );

            if (!existing) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            const portfolio = await portfolioRepository.updatePortfolio(
                portfolioId,
                userId,
                input
            );

            return { message: localization.portfolio.update, data: portfolio };
        },

        deletePortfolio: async ({ userId, portfolioId }) => {
            const existing = await portfolioRepository.findPortfolioById(
                portfolioId,
                userId
            );

            if (!existing) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            const activeCount =
                await portfolioRepository.countActiveByUser(userId);

            /**
             * Users must always have at least one portfolio. Soft-deleting the last
             * one is blocked here; the physical purge (after PORTFOLIO_SOFT_DELETE_GRACE_DAYS)
             * runs as a background job and never touches the last remaining portfolio.
             */
            if (activeCount <= 1) {
                throw BadRequestError(localization.portfolio.lastPortfolio);
            }

            await portfolioRepository.softDeletePortfolio(portfolioId, userId);

            return { message: localization.portfolio.delete };
        },

        listDeletedPortfolios: async ({ userId, query }) => {
            const { cursor, limit } = query;

            const [{ items, nextCursor }, total] = await Promise.all([
                portfolioRepository.findDeletedPortfoliosByUser(userId, {
                    cursor,
                    limit,
                }),
                portfolioRepository.countDeletedByUser(userId),
            ]);

            return {
                message: localization.portfolio.deletedList,
                data: { items, total, nextCursor },
            };
        },

        restorePortfolio: async ({ userId, portfolioId }) => {
            const deleted = await portfolioRepository.findDeletedPortfolioById(
                portfolioId,
                userId
            );

            if (!deleted) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            const portfolio = await portfolioRepository.restorePortfolio(
                portfolioId,
                userId
            );

            return { message: localization.portfolio.restore, data: portfolio };
        },

        getSelectedPortfolio: async ({ userId }) => {
            const portfolio =
                await portfolioRepository.findSelectedPortfolio(userId);

            return {
                message: localization.portfolio.getSelected,
                data: portfolio,
            };
        },

        clearSelectedPortfolio: async ({ userId }) => {
            const portfolio =
                await portfolioRepository.findSelectedPortfolio(userId);

            if (portfolio) {
                await portfolioRepository.clearSelectedPortfolio(userId);
            }

            return {
                message: localization.portfolio.getSelected,
            };
        },

        selectPortfolio: async ({ userId, portfolioId }) => {
            const portfolio = await portfolioRepository.findPortfolioById(
                portfolioId,
                userId
            );

            if (!portfolio) {
                throw NotFoundError(localization.portfolio.notFound);
            }

            await portfolioRepository.selectPortfolio(userId, portfolioId);

            return { message: localization.portfolio.select, data: portfolio };
        },

        getDashboardSummary: async ({ userId }) => {
            const { portfolios, assetRows, priceEntries } =
                await fetchDashboardData(userId);

            return {
                message: localization.portfolio.dashboardSummary,
                data: buildDashboardSummary(
                    portfolios,
                    assetRows,
                    priceEntries
                ),
            };
        },

        getDashboardSummaryStream: async ({ userId, onUpdate }) => {
            const { portfolios, assetRows, priceEntries } =
                await fetchDashboardData(userId);

            const symbols = [
                ...new Set(assetRows.map((row) => row.asset.symbol)),
            ];

            // Mutable so a tick only patches the symbol that changed - the full
            // aggregation is then cheap in-memory work, no re-fetch needed.
            const livePriceEntries = new Map(priceEntries);

            const unsubscribes = symbols.map((symbol) =>
                subscribeToPrice(symbol, (entry) => {
                    livePriceEntries.set(symbol, entry);

                    onUpdate(
                        buildDashboardSummary(
                            portfolios,
                            assetRows,
                            livePriceEntries
                        )
                    );
                })
            );

            return {
                message: localization.portfolio.dashboardSummary,
                data: buildDashboardSummary(
                    portfolios,
                    assetRows,
                    priceEntries
                ),
                unsubscribe: () =>
                    unsubscribes.forEach((unsubscribe) => unsubscribe()),
            };
        },

        getPortfolioOverview: async ({ userId, portfolioId }) => {
            const { assetRows, priceEntries } =
                await fetchPortfolioOverviewData(userId, portfolioId);

            return {
                message: localization.portfolio.overview,
                data: computePortfolioTotals(assetRows, priceEntries),
            };
        },

        getPortfolioOverviewStream: async ({
            userId,
            portfolioId,
            onUpdate,
        }) => {
            const { assetRows, priceEntries } =
                await fetchPortfolioOverviewData(userId, portfolioId);

            const symbols = [
                ...new Set(assetRows.map((row) => row.asset.symbol)),
            ];

            const livePriceEntries = new Map(priceEntries);

            const unsubscribes = symbols.map((symbol) =>
                subscribeToPrice(symbol, (entry) => {
                    livePriceEntries.set(symbol, entry);

                    onUpdate(
                        computePortfolioTotals(assetRows, livePriceEntries)
                    );
                })
            );

            return {
                message: localization.portfolio.overview,
                data: computePortfolioTotals(assetRows, priceEntries),
                unsubscribe: () =>
                    unsubscribes.forEach((unsubscribe) => unsubscribe()),
            };
        },
    };
};

addDIResolverName(createPortfolioService, "portfolioService");
