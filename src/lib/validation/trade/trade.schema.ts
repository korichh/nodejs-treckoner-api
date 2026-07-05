/* eslint-disable no-magic-numbers */
import z from "zod";
import { TradeSideEnum } from "@prisma/client";
import { tagItemSchema } from "../tag/tag.schema.js";
import { localization } from "@/lib/localization/localization.js";
import { MAX_TAGS_PER_TRADE } from "@/lib/domain/trade/trade.const.js";
import {
    periodSchema,
    queryArraySchema,
    sortSchema,
} from "../shared.schema.js";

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
    tagIds: queryArraySchema(z.uuid()).optional(),
});

export type ListTradesQuery = z.infer<typeof listTradesQuerySchema>;

export const listAssetsQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().optional(),
});

export type ListAssetsQuery = z.infer<typeof listAssetsQuerySchema>;

export const assetUpsertSchema = z.object({
    symbol: z.string().trim().min(1).max(50),
    baseAsset: z.string().trim().min(1).max(20),
    baseAssetName: z.string().trim().max(100).nullable().optional(),
    quoteAsset: z.string().trim().min(1).max(20),
    status: z.string().trim().min(1).max(50),
    isSpotTradingAllowed: z.boolean(),
});

export type AssetUpsert = z.infer<typeof assetUpsertSchema>;

export const createTradeBodySchema = z.object({
    asset: assetUpsertSchema,
    side: z.enum(TradeSideEnum),
    price: z
        .string()
        .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive),
    amount: z
        .string()
        .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive),
    feeRate: z
        .string()
        .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive)
        .optional()
        .default("0"),
    executedAt: z.coerce.date(),
    note: z.string().trim().max(1000).nullable().optional(),
    tagIds: z
        .array(z.uuid())
        .max(MAX_TAGS_PER_TRADE, localization.validation.tooManyTags)
        .optional()
        .default([]),
});

export type CreateTradeBody = z.infer<typeof createTradeBodySchema>;

export const updateTradeBodySchema = z
    .object({
        side: z.enum(TradeSideEnum).optional(),
        price: z
            .string()
            .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive)
            .optional(),
        amount: z
            .string()
            .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive)
            .optional(),
        feeRate: z
            .string()
            .regex(/^\d+(\.\d+)?$/, localization.validation.mustBePositive)
            .optional(),
        executedAt: z.coerce.date().optional(),
        note: z.string().trim().max(1000).nullable().optional(),
        tagIds: z
            .array(z.uuid())
            .max(MAX_TAGS_PER_TRADE, localization.validation.tooManyTags)
            .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
        message: localization.validation.atLeastOneProvided,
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
    status: z.string(),
    isSpotTradingAllowed: z.boolean(),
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
        assets: z.array(tradeAssetSchema),
        tags: z.array(tagItemSchema),
    }),
});

export type TradeFiltersResponse = z.infer<typeof tradeFiltersResponseSchema>;

const assetSummarySchema = z.object({
    asset: tradeAssetSchema,
    holdings: z.string(),
    avgEntry: z.string(),
    totalSpent: z.string(),
    totalReceived: z.string(),
    realizedPnl: z.string(),
    unrealizedPnl: z.string().nullable(),
    currentPrice: z.string().nullable(),
    marketValue: z.string().nullable(),
    tradeCount: z.number().int(),
});

export type AssetSummary = z.infer<typeof assetSummarySchema>;

export const listAssetsResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(assetSummarySchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListAssetsResponse = z.infer<typeof listAssetsResponseSchema>;

const assetDetailSchema = assetSummarySchema.extend({
    price24hChangePercent: z.string().nullable(),
    recentTrades: z.array(tradeItemSchema),
});

export type AssetDetail = z.infer<typeof assetDetailSchema>;

export const getAssetResponseSchema = z.object({
    message: z.string(),
    data: assetDetailSchema,
});

export type GetAssetResponse = z.infer<typeof getAssetResponseSchema>;
