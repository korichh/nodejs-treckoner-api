import { addDIResolverName } from "@/lib/awilix/awilix.js";
import { BaseRepository, generateRepository } from "../generate.repository.js";
import { AssetRepository } from "@/database/repositories/asset/asset.repository.js";
import {
    getCursorParams,
    getNextCursor,
} from "@/lib/pagination/cursor.pagination.js";
import {
    PriceAlertSelect,
    priceAlertSelectFields,
} from "./price-alert.repository.const.js";
import {
    AssetSelect,
    assetSelectFields,
} from "@/database/repositories/asset/asset.repository.const.js";
import {
    AlertChannelEnum,
    AlertDirectionEnum,
    AlertStatusEnum,
    AlertTargetModeEnum,
    Prisma,
    PrismaClient,
} from "@prisma/client";

export type PriceAlertRepository = BaseRepository<"priceAlert"> & {
    createAlert: (
        portfolioId: string,
        assetId: string,
        data: {
            symbol: string;
            direction: AlertDirectionEnum;
            targetMode: AlertTargetModeEnum;
            targetValue: Prisma.Decimal;
            targetPrice: Prisma.Decimal;
            note?: string | null;
            repeat: boolean;
            channels: AlertChannelEnum[];
            armed: boolean;
        }
    ) => Promise<PriceAlertSelect>;

    findAlertsByPortfolio: (
        portfolioId: string,
        params: {
            cursor?: string;
            limit: number;
            where?: Prisma.PriceAlertWhereInput;
        }
    ) => Promise<{ items: PriceAlertSelect[]; nextCursor: string | null }>;

    countAlertsByPortfolio: (
        portfolioId: string,
        where?: Prisma.PriceAlertWhereInput
    ) => Promise<number>;

    findAlertByIdOrFail: (
        alertId: string,
        portfolioId: string
    ) => Promise<PriceAlertSelect>;

    cancelAlert: (
        alertId: string,
        portfolioId: string,
        assetId: string
    ) => Promise<{ assetDeleted: boolean }>;

    findActiveBySymbol: (symbol: string) => Promise<PriceAlertSelect[]>;

    markTriggered: (
        alertId: string,
        assetId: string,
        data: { actualPrice: Prisma.Decimal; status: AlertStatusEnum }
    ) => Promise<{ assetDeleted: boolean }>;

    rearm: (alertId: string) => Promise<void>;

    findDistinctAssetsByPortfolio: (
        portfolioId: string
    ) => Promise<AssetSelect[]>;

    updateAlert: (
        alertId: string,
        data: {
            direction: AlertDirectionEnum;
            targetMode: AlertTargetModeEnum;
            targetValue: Prisma.Decimal;
            targetPrice: Prisma.Decimal;
            note?: string | null;
            repeat: boolean;
            channels: AlertChannelEnum[];
            armed: boolean;
        }
    ) => Promise<PriceAlertSelect>;

    deleteAlert: (
        alertId: string,
        portfolioId: string,
        assetId: string
    ) => Promise<{ assetDeleted: boolean }>;
};

export const createPriceAlertRepository = (
    prisma: PrismaClient,
    assetRepository: AssetRepository
): PriceAlertRepository => {
    const repository = generateRepository(prisma, "PriceAlert");

    return {
        ...repository,

        createAlert: (portfolioId, assetId, data) =>
            prisma.priceAlert.create({
                data: {
                    portfolioId,
                    assetId,
                    symbol: data.symbol,
                    direction: data.direction,
                    targetMode: data.targetMode,
                    targetValue: data.targetValue,
                    targetPrice: data.targetPrice,
                    note: data.note ?? null,
                    repeat: data.repeat,
                    channels: data.channels,
                    armed: data.armed,
                },
                select: priceAlertSelectFields,
            }),

        findAlertsByPortfolio: async (
            portfolioId,
            { cursor, limit, where = {} }
        ) => {
            const rows = await prisma.priceAlert.findMany({
                where: { portfolioId, ...where },
                select: priceAlertSelectFields,
                orderBy: [{ createdAt: "desc" }, { id: "asc" }],
                ...getCursorParams({ cursor, limit }),
            });

            return {
                items: rows.slice(0, limit),
                nextCursor: getNextCursor(rows, limit),
            };
        },

        countAlertsByPortfolio: (portfolioId, where = {}) =>
            prisma.priceAlert.count({ where: { portfolioId, ...where } }),

        findAlertByIdOrFail: (alertId, portfolioId) =>
            prisma.priceAlert.findFirstOrThrow({
                where: { id: alertId, portfolioId },
                select: priceAlertSelectFields,
            }),

        cancelAlert: (alertId, portfolioId, assetId) =>
            prisma.$transaction(async (tx) => {
                await tx.priceAlert.updateMany({
                    where: {
                        id: alertId,
                        portfolioId,
                        status: AlertStatusEnum.Active,
                    },
                    data: { status: AlertStatusEnum.Cancelled },
                });

                const assetDeleted = await assetRepository.deleteAssetIfUnused(
                    tx,
                    assetId
                );

                return { assetDeleted };
            }),

        findActiveBySymbol: (symbol) =>
            prisma.priceAlert.findMany({
                where: { symbol, status: AlertStatusEnum.Active },
                select: priceAlertSelectFields,
            }),

        markTriggered: (alertId, assetId, { actualPrice, status }) =>
            prisma.$transaction(async (tx) => {
                await tx.priceAlert.update({
                    where: { id: alertId },
                    data: {
                        status,
                        armed: false,
                        actualPrice,
                        triggeredAt: new Date(),
                    },
                });

                const assetDeleted = await assetRepository.deleteAssetIfUnused(
                    tx,
                    assetId
                );

                return { assetDeleted };
            }),

        rearm: async (alertId) => {
            await prisma.priceAlert.update({
                where: { id: alertId },
                data: { armed: true },
            });
        },

        findDistinctAssetsByPortfolio: async (portfolioId) => {
            const rows = await prisma.priceAlert.findMany({
                where: { portfolioId },
                select: { asset: { select: assetSelectFields } },
                distinct: ["assetId"],
                orderBy: { asset: { symbol: "asc" } },
            });

            return rows.map((r) => r.asset);
        },

        // Editing always resets the alert to a fresh, Active watch -
        // this is also how a Cancelled/Triggered alert gets reactivated.
        updateAlert: (alertId, data) =>
            prisma.priceAlert.update({
                where: { id: alertId },
                data: {
                    direction: data.direction,
                    targetMode: data.targetMode,
                    targetValue: data.targetValue,
                    targetPrice: data.targetPrice,
                    note: data.note ?? null,
                    repeat: data.repeat,
                    channels: data.channels,
                    status: AlertStatusEnum.Active,
                    armed: data.armed,
                    triggeredAt: null,
                    actualPrice: null,
                },
                select: priceAlertSelectFields,
            }),

        deleteAlert: (alertId, portfolioId, assetId) =>
            prisma.$transaction(async (tx) => {
                await tx.priceAlert.deleteMany({
                    where: { id: alertId, portfolioId },
                });

                const assetDeleted = await assetRepository.deleteAssetIfUnused(
                    tx,
                    assetId
                );

                return { assetDeleted };
            }),
    };
};

addDIResolverName(createPriceAlertRepository, "priceAlertRepository");
