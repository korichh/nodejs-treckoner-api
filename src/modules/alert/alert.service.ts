import { Bullmq } from "@/plugins/bullmq.js";
import { BadRequestError } from "@/lib/errors/errors.js";
import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BinanceService } from "@/lib/binance/binance.service.js";
import { localization } from "@/lib/localization/localization.js";
import { AlertStatusEvents } from "@/plugins/alert-status-events.js";
import { mapAlertToSummary } from "@/lib/domain/alert/alert.mapper.js";
import { buildAlertsFilter } from "@/lib/domain/alert/alert.filter.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import { AssetPriceWorkerJob } from "@/worker/workers/asset-price/asset-price.types.js";
import {
    AssetPriceEvents,
    AssetPriceListener,
} from "@/plugins/asset-price-events.js";
import { PortfolioRepository } from "@/database/repositories/portfolio/portfolio.repository.js";
import { PriceAlertRepository } from "@/database/repositories/price-alert/price-alert.repository.js";
import { PortfolioAssetRepository } from "@/database/repositories/portfolio-asset/portfolio-asset.repository.js";
import {
    applyPriceToAlertSummary,
    hasCrossedTarget,
    resolveTargetPrice,
} from "@/lib/domain/alert/alert.utils.js";
import {
    AlertChannelEnum,
    AlertDirectionEnum,
    AlertStatusEnum,
    AlertTargetModeEnum,
    Prisma,
} from "@prisma/client";
import {
    AlertFiltersResponse,
    AlertSummary,
    CancelAlertResponse,
    CreateAlertBody,
    CreateAlertResponse,
    DeleteAlertResponse,
    ListAlertsQuery,
    ListAlertsResponse,
    UpdateAlertBody,
    UpdateAlertResponse,
} from "@/lib/validation/alert/alert.schema.js";

export type AlertService = {
    createAlert: (args: {
        userId: string;
        portfolioId: string;
        input: CreateAlertBody;
    }) => Promise<CreateAlertResponse>;

    listAlerts: (args: {
        userId: string;
        portfolioId: string;
        query: ListAlertsQuery;
    }) => Promise<ListAlertsResponse>;

    getAlertFilters: (args: {
        userId: string;
        portfolioId: string;
    }) => Promise<AlertFiltersResponse>;

    cancelAlert: (args: {
        userId: string;
        portfolioId: string;
        alertId: string;
    }) => Promise<CancelAlertResponse>;

    updateAlert: (args: {
        userId: string;
        portfolioId: string;
        alertId: string;
        input: UpdateAlertBody;
    }) => Promise<UpdateAlertResponse>;

    deleteAlert: (args: {
        userId: string;
        portfolioId: string;
        alertId: string;
    }) => Promise<DeleteAlertResponse>;

    listAlertsStream: (args: {
        userId: string;
        portfolioId: string;
        query: ListAlertsQuery;
        onUpdate: (data: AlertSummary) => void;
    }) => Promise<ListAlertsResponse & { unsubscribe: () => void }>;
};

export const createAlertService = (
    portfolioRepository: PortfolioRepository,
    portfolioAssetRepository: PortfolioAssetRepository,
    priceAlertRepository: PriceAlertRepository,
    assetRepository: AssetRepository,
    binanceService: BinanceService,
    bullmq: Bullmq,
    assetPriceEvents: AssetPriceEvents,
    alertStatusEvents: AlertStatusEvents
): AlertService => {
    const fetchAlertsSummary = async (
        portfolioId: string,
        query: ListAlertsQuery
    ): Promise<{
        items: AlertSummary[];
        total: number;
        nextCursor: string | null;
    }> => {
        const { cursor, limit, status, direction, period, assetIds } = query;

        const where = buildAlertsFilter({
            status,
            direction,
            period,
            assetIds,
        });

        const [{ items: rows, nextCursor }, total] = await Promise.all([
            priceAlertRepository.findAlertsByPortfolio(portfolioId, {
                cursor,
                limit,
                where,
            }),
            priceAlertRepository.countAlertsByPortfolio(portfolioId, where),
        ]);

        const symbols = [...new Set(rows.map((row) => row.symbol))];
        const priceMap = await binanceService.getPrices({ symbols });

        const items = rows.map((row) =>
            mapAlertToSummary(row, priceMap.get(row.symbol) ?? null)
        );

        return { items, total, nextCursor };
    };

    const subscribeToPrice = (
        symbol: string,
        onTick: AssetPriceListener
    ): (() => void) => {
        assetPriceEvents.subscribe(symbol, onTick);

        return () => assetPriceEvents.unsubscribe(symbol, onTick);
    };

    // Shared by createAlert and updateAlert: fetches a fresh current price
    // and the position's avg entry, then resolves the requested condition
    // into an absolute targetPrice. Lives here (not alert.utils.ts) because
    // it orchestrates calls to binanceService/portfolioAssetRepository -
    // utils only holds pure math with no I/O.
    const resolveAlertPricing = async (
        portfolioId: string,
        assetId: string,
        symbol: string,
        direction: AlertDirectionEnum,
        targetMode: AlertTargetModeEnum,
        targetValue: Prisma.Decimal
    ): Promise<{
        currentPrice: Prisma.Decimal;
        targetPrice: Prisma.Decimal;
    }> => {
        const [{ currentPrice }, portfolioAsset] = await Promise.all([
            binanceService.getMarketData({ symbol }),
            portfolioAssetRepository.findAssetById(portfolioId, assetId),
        ]);

        if (currentPrice === null) {
            throw BadRequestError(localization.alert.priceUnavailable);
        }

        const avgEntry =
            portfolioAsset && portfolioAsset.totalBought.gt(0)
                ? portfolioAsset.totalBoughtValue.div(
                    portfolioAsset.totalBought
                )
                : null;

        const targetPrice = resolveTargetPrice(
            direction,
            targetMode,
            targetValue,
            currentPrice,
            avgEntry
        );

        return { currentPrice, targetPrice };
    };

    const sanitizeChannels = async (
        portfolioId: string,
        channels: AlertChannelEnum[]
    ): Promise<AlertChannelEnum[]> => {
        const contact = await portfolioRepository.findOwnerContact(portfolioId);

        const isTelegramLinked = !!contact?.telegramChatId;

        if (channels.includes(AlertChannelEnum.Telegram) && !isTelegramLinked) {
            return channels.filter(
                (channel) => channel !== AlertChannelEnum.Telegram
            );
        }

        return channels;
    };

    return {
        // The asset may not exist in our DB yet - a price alert can be set on
        // a symbol the user doesn't hold or trade at all - so it's upserted.
        createAlert: async ({ userId, portfolioId, input }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const asset = await assetRepository.upsertAsset(input.asset);

            const targetValue = new Prisma.Decimal(input.targetValue);

            const { currentPrice, targetPrice } = await resolveAlertPricing(
                portfolioId,
                asset.id,
                asset.symbol,
                input.direction,
                input.targetMode,
                targetValue
            );

            const crossed = hasCrossedTarget(
                input.direction,
                targetPrice,
                currentPrice
            );

            if (crossed && !input.repeat) {
                throw BadRequestError(localization.alert.alreadyCrossed);
            }

            const alert = await priceAlertRepository.createAlert(
                portfolioId,
                asset.id,
                {
                    symbol: asset.symbol,
                    direction: input.direction,
                    targetMode: input.targetMode,
                    targetValue,
                    targetPrice,
                    note: input.note,
                    repeat: input.repeat,
                    channels: input.channels,
                    armed: !crossed,
                }
            );

            await bullmq.assetPrice.addTyped(AssetPriceWorkerJob.Subscribe, {
                symbol: asset.symbol,
            });

            return {
                message: localization.alert.create,
                data: mapAlertToSummary(alert, currentPrice),
            };
        },

        listAlerts: async ({ userId, portfolioId, query }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAlertsSummary(portfolioId, query);

            return { message: localization.alert.list, data };
        },

        getAlertFilters: async ({ userId, portfolioId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const assets =
                await priceAlertRepository.findDistinctAssetsByPortfolio(
                    portfolioId
                );

            return {
                message: localization.alert.filters,
                data: {
                    directions: Object.values(AlertDirectionEnum),
                    assets,
                },
            };
        },

        cancelAlert: async ({ userId, portfolioId, alertId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const alert = await priceAlertRepository.findAlertByIdOrFail(
                alertId,
                portfolioId
            );

            if (alert.status !== AlertStatusEnum.Active) {
                throw BadRequestError(localization.alert.onlyActiveCancellable);
            }

            const { assetDeleted } = await priceAlertRepository.cancelAlert(
                alertId,
                portfolioId,
                alert.asset.id
            );

            if (assetDeleted) {
                await bullmq.assetPrice.addTyped(
                    AssetPriceWorkerJob.Unsubscribe,
                    { symbol: alert.symbol }
                );
            }

            return { message: localization.alert.cancel };
        },

        updateAlert: async ({ userId, portfolioId, alertId, input }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const channels = await sanitizeChannels(
                portfolioId,
                input.channels
            );

            if (channels.length === 0) {
                throw BadRequestError(localization.alert.noChannelProvided);
            }

            const alert = await priceAlertRepository.findAlertByIdOrFail(
                alertId,
                portfolioId
            );

            const targetValue = new Prisma.Decimal(input.targetValue);

            const { currentPrice, targetPrice } = await resolveAlertPricing(
                portfolioId,
                alert.asset.id,
                alert.symbol,
                input.direction,
                input.targetMode,
                targetValue
            );

            const crossed = hasCrossedTarget(
                input.direction,
                targetPrice,
                currentPrice
            );

            if (crossed && !input.repeat) {
                throw BadRequestError(localization.alert.alreadyCrossed);
            }

            const updated = await priceAlertRepository.updateAlert(alertId, {
                direction: input.direction,
                targetMode: input.targetMode,
                targetValue,
                targetPrice,
                note: input.note,
                repeat: input.repeat,
                channels,
                armed: !crossed,
            });

            // Guarantees the worker is subscribed - matters when reactivating
            // an alert whose symbol may have been unsubscribed in the meantime.
            await bullmq.assetPrice.addTyped(AssetPriceWorkerJob.Subscribe, {
                symbol: alert.symbol,
            });

            return {
                message: localization.alert.update,
                data: mapAlertToSummary(updated, currentPrice),
            };
        },

        deleteAlert: async ({ userId, portfolioId, alertId }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const alert = await priceAlertRepository.findAlertByIdOrFail(
                alertId,
                portfolioId
            );

            if (alert.status === AlertStatusEnum.Active) {
                throw BadRequestError(localization.alert.cannotDeleteActive);
            }

            const { assetDeleted } = await priceAlertRepository.deleteAlert(
                alertId,
                portfolioId,
                alert.asset.id
            );

            if (assetDeleted) {
                await bullmq.assetPrice.addTyped(
                    AssetPriceWorkerJob.Unsubscribe,
                    { symbol: alert.symbol }
                );
            }

            return { message: localization.alert.delete };
        },

        listAlertsStream: async ({ userId, portfolioId, query, onUpdate }) => {
            await portfolioRepository.findPortfolioByIdOrFail(
                portfolioId,
                userId
            );

            const data = await fetchAlertsSummary(portfolioId, query);

            const unsubscribes = data.items.map((alertSummary) => {
                let currentSummary = alertSummary;

                const unsubscribePrice = subscribeToPrice(
                    currentSummary.asset.symbol,
                    (entry) => {
                        currentSummary = applyPriceToAlertSummary(
                            currentSummary,
                            new Prisma.Decimal(entry.price)
                        );

                        onUpdate(currentSummary);
                    }
                );

                // The worker publishes here the moment it actually flips this
                // alert's status (trigger/rearm) - refetch and push right
                // away instead of waiting for/inferring it from a price tick.
                const onStatusChanged = (): void => {
                    void (async () => {
                        try {
                            const row =
                                await priceAlertRepository.findAlertByIdOrFail(
                                    alertSummary.id,
                                    portfolioId
                                );

                            const price =
                                currentSummary.currentPrice === null
                                    ? null
                                    : new Prisma.Decimal(
                                        currentSummary.currentPrice
                                    );

                            currentSummary = mapAlertToSummary(row, price);
                            onUpdate(currentSummary);
                        } catch {
                            // Alert was deleted since the event fired - nothing to push.
                        }
                    })();
                };

                alertStatusEvents.subscribe(alertSummary.id, onStatusChanged);

                return () => {
                    unsubscribePrice();

                    alertStatusEvents.unsubscribe(
                        alertSummary.id,
                        onStatusChanged
                    );
                };
            });

            return {
                message: localization.alert.list,
                data,
                unsubscribe: () =>
                    unsubscribes.forEach((unsubscribe) => unsubscribe()),
            };
        },
    };
};

addDIResolverName(createAlertService, "alertService");
