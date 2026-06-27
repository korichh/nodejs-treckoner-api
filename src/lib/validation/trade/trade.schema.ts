/* eslint-disable no-magic-numbers */
import z from "zod";
import {
    periodSchema,
    queryArraySchema,
    sortSchema,
} from "../shared.schema.js";
import {
    AssetTypeEnum,
    PortfolioTypeEnum,
    TradeSideEnum,
} from "@prisma/client";

export const portfolioIdParamSchema = z.object({
    portfolioId: z.uuid(),
});

export type PortfolioIdParam = z.infer<typeof portfolioIdParamSchema>;

export const tradeParamSchema = z.object({
    portfolioId: z.uuid(),
    tradeId: z.uuid(),
});

export type TradeParam = z.infer<typeof tradeParamSchema>;

export const assetParamSchema = z.object({
    portfolioId: z.uuid(),
    assetId: z.uuid(),
});

export type AssetParam = z.infer<typeof assetParamSchema>;

export const listTradesQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: sortSchema,
    side: z.enum(TradeSideEnum).optional(),
    period: periodSchema.optional(),
    assetIds: queryArraySchema(z.uuid()).optional(),
});

export type ListTradesQuery = z.infer<typeof listTradesQuerySchema>;

export const assetUpsertSchema = z.object({
    symbol: z.string().trim().min(1).max(50),
    baseAsset: z.string().trim().min(1).max(20),
    baseAssetName: z.string().trim().max(100).nullable().optional(),
    quoteAsset: z.string().trim().min(1).max(20),
    status: z.string().trim().min(1).max(50),
    isSpotTradingAllowed: z.boolean(),
    type: z.enum(AssetTypeEnum),
});

export type AssetUpsert = z.infer<typeof assetUpsertSchema>;

export const createTradeBodySchema = z.object({
    asset: assetUpsertSchema,
    side: z.enum(TradeSideEnum),
    price: z.string().regex(/^\d+(\.\d+)?$/, "Must be a positive number"),
    amount: z.string().regex(/^\d+(\.\d+)?$/, "Must be a positive number"),
    feeRate: z
        .string()
        .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
        .optional()
        .default("0"),
    executedAt: z.coerce.date(),
    note: z.string().trim().max(1000).nullable().optional(),
    tagIds: z.array(z.uuid()).optional().default([]),
    leverage: z
        .string()
        .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
        .nullable()
        .optional(),
    margin: z
        .string()
        .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
        .nullable()
        .optional(),
    liquidationPrice: z
        .string()
        .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
        .nullable()
        .optional(),
});

export type CreateTradeBody = z.infer<typeof createTradeBodySchema>;

export const updateTradeBodySchema = z
    .object({
        side: z.enum(TradeSideEnum).optional(),
        price: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .optional(),
        amount: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .optional(),
        feeRate: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .optional(),
        executedAt: z.coerce.date().optional(),
        note: z.string().trim().max(1000).nullable().optional(),
        tagIds: z.array(z.uuid()).optional(),
        leverage: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .nullable()
            .optional(),
        margin: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .nullable()
            .optional(),
        liquidationPrice: z
            .string()
            .regex(/^\d+(\.\d+)?$/, "Must be a positive number")
            .nullable()
            .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: "At least one field must be provided",
    });

export type UpdateTradeBody = z.infer<typeof updateTradeBodySchema>;

export const tradeTagSchema = z.object({
    id: z.uuid(),
    name: z.string(),
    color: z.string(),
});

export const tradeAssetSchema = z.object({
    id: z.uuid(),
    symbol: z.string(),
    baseAsset: z.string(),
    baseAssetName: z.string().nullable(),
    quoteAsset: z.string(),
    type: z.enum(AssetTypeEnum),
});

export const tradeItemSchema = z.object({
    id: z.uuid(),
    side: z.enum(TradeSideEnum),
    asset: tradeAssetSchema,
    price: z.string(),
    amount: z.string(),
    total: z.string(),
    feeRate: z.string(),
    fee: z.string(),
    leverage: z.string().nullable(),
    margin: z.string().nullable(),
    liquidationPrice: z.string().nullable(),
    executedAt: z.date(),
    note: z.string().nullable(),
    tags: z.array(tradeTagSchema),
    createdAt: z.date(),
    updatedAt: z.date(),
});

export type TradeItem = z.infer<typeof tradeItemSchema>;

export const listTradesResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(tradeItemSchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListTradesResponse = z.infer<typeof listTradesResponseSchema>;

export const getTradeResponseSchema = z.object({
    message: z.string(),
    data: tradeItemSchema,
});

export type GetTradeResponse = z.infer<typeof getTradeResponseSchema>;

export const createTradeResponseSchema = z.object({
    message: z.string(),
    data: tradeItemSchema,
});

export type CreateTradeResponse = z.infer<typeof createTradeResponseSchema>;

export const updateTradeResponseSchema = z.object({
    message: z.string(),
    data: tradeItemSchema,
});

export type UpdateTradeResponse = z.infer<typeof updateTradeResponseSchema>;

export const deleteTradeResponseSchema = z.object({
    message: z.string(),
});

export type DeleteTradeResponse = z.infer<typeof deleteTradeResponseSchema>;

export const tradeFiltersResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        sides: z.array(z.enum(TradeSideEnum)),
        assets: z.array(
            z.object({
                id: z.uuid(),
                symbol: z.string(),
                baseAsset: z.string(),
                baseAssetName: z.string().nullable(),
                quoteAsset: z.string(),
            })
        ),
    }),
});

export type TradeFiltersResponse = z.infer<typeof tradeFiltersResponseSchema>;

const spotAssetSummarySchema = z.object({
    portfolioType: z.literal(PortfolioTypeEnum.Spot),
    asset: tradeAssetSchema,
    holdings: z.string(),
    avgEntry: z.string(),
    totalSpent: z.string(),
    totalReceived: z.string(),
    realizedPnl: z.string(),
    unrealizedPnl: z.string().nullable(),
    marketValue: z.string().nullable(),
    tradeCount: z.number().int(),
});

export type SpotAssetSummary = z.infer<typeof spotAssetSummarySchema>;

const futuresAssetSummarySchema = z.object({
    portfolioType: z.literal(PortfolioTypeEnum.Futures),
    asset: tradeAssetSchema,
    side: z.enum(TradeSideEnum),
    leverage: z.string(),
    size: z.string(),
    entryPrice: z.string(),
    liquidationPrice: z.string().nullable(),
    margin: z.string(),
    unrealizedPnl: z.string().nullable(),
    tradeCount: z.number().int(),
});

export type FuturesAssetSummary = z.infer<typeof futuresAssetSummarySchema>;

export const listAssetsResponseSchema = z.object({
    message: z.string(),
    data: z.array(
        z.discriminatedUnion("portfolioType", [
            spotAssetSummarySchema,
            futuresAssetSummarySchema,
        ])
    ),
});

export type ListAssetsResponse = z.infer<typeof listAssetsResponseSchema>;

const spotAssetDetailSchema = spotAssetSummarySchema.extend({
    price24hChangePercent: z.string().nullable(),
    recentTrades: z.array(tradeItemSchema),
});

export type SpotAssetDetail = z.infer<typeof spotAssetDetailSchema>;

const futuresAssetDetailSchema = futuresAssetSummarySchema.extend({
    recentTrades: z.array(tradeItemSchema),
});

export type FuturesAssetDetail = z.infer<typeof futuresAssetDetailSchema>;

export const getAssetResponseSchema = z.object({
    message: z.string(),
    data: z.discriminatedUnion("portfolioType", [
        spotAssetDetailSchema,
        futuresAssetDetailSchema,
    ]),
});

export type GetAssetResponse = z.infer<typeof getAssetResponseSchema>;
