/* eslint-disable no-magic-numbers */
import z from "zod";
import { periodSchema, queryArraySchema } from "../shared.schema.js";
import {
    assetUpsertSchema,
    tradeAssetSchema,
} from "@/lib/validation/trade/trade.schema.js";
import {
    AlertChannelEnum,
    AlertDirectionEnum,
    AlertStatusEnum,
    AlertTargetModeEnum,
} from "@prisma/client";

export const alertParamSchema = z.object({
    portfolioId: z.uuid(),
    alertId: z.uuid(),
});

export type AlertParam = z.infer<typeof alertParamSchema>;

// Only Email is accepted today - Telegram is a real enum member in the domain
// model (and shown, disabled, in the UI) so enabling it later only means
// widening this line and building the delivery worker, not a migration.
export const alertChannelsSchema = z
    .array(z.literal(AlertChannelEnum.Email))
    .min(1);

export const createAlertBodySchema = z.object({
    asset: assetUpsertSchema,
    direction: z.enum(AlertDirectionEnum),
    targetMode: z.enum(AlertTargetModeEnum),
    targetValue: z.coerce.number().positive(),
    note: z.string().trim().max(200).optional(),
    repeat: z.boolean().default(false),
    channels: alertChannelsSchema,
});

export type CreateAlertBody = z.infer<typeof createAlertBodySchema>;

export const updateAlertBodySchema = createAlertBodySchema.omit({
    asset: true,
});

export type UpdateAlertBody = z.infer<typeof updateAlertBodySchema>;

export const listAlertsQuerySchema = z.object({
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    status: z.enum(AlertStatusEnum).optional(),
    direction: z.enum(AlertDirectionEnum).optional(),
    period: periodSchema.optional(),
    assetIds: queryArraySchema(z.uuid()).optional(),
});

export type ListAlertsQuery = z.infer<typeof listAlertsQuerySchema>;

const alertSummarySchema = z.object({
    id: z.uuid(),
    asset: tradeAssetSchema,
    direction: z.enum(AlertDirectionEnum),
    targetMode: z.enum(AlertTargetModeEnum),
    targetValue: z.string(),
    targetPrice: z.string(),
    currentPrice: z.string().nullable(),
    deltaAbsolute: z.string().nullable(),
    deltaPercent: z.string().nullable(),
    note: z.string().nullable(),
    repeat: z.boolean(),
    channels: z.array(z.enum(AlertChannelEnum)),
    status: z.enum(AlertStatusEnum),
    triggeredAt: z.iso.datetime().nullable(),
    actualPrice: z.string().nullable(),
    createdAt: z.iso.datetime(),
});

export type AlertSummary = z.infer<typeof alertSummarySchema>;

export const createAlertResponseSchema = z.object({
    message: z.string(),
    data: alertSummarySchema,
});

export type CreateAlertResponse = z.infer<typeof createAlertResponseSchema>;

export const updateAlertResponseSchema = z.object({
    message: z.string(),
    data: alertSummarySchema,
});

export type UpdateAlertResponse = z.infer<typeof updateAlertResponseSchema>;

export const listAlertsResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        items: z.array(alertSummarySchema),
        total: z.number().int(),
        nextCursor: z.string().nullable(),
    }),
});

export type ListAlertsResponse = z.infer<typeof listAlertsResponseSchema>;

export const cancelAlertResponseSchema = z.object({
    message: z.string(),
});

export type CancelAlertResponse = z.infer<typeof cancelAlertResponseSchema>;

export const deleteAlertResponseSchema = z.object({
    message: z.string(),
});

export type DeleteAlertResponse = z.infer<typeof deleteAlertResponseSchema>;

export const alertFiltersResponseSchema = z.object({
    message: z.string(),
    data: z.object({
        directions: z.array(z.enum(AlertDirectionEnum)),
        assets: z.array(tradeAssetSchema),
    }),
});

export type AlertFiltersResponse = z.infer<typeof alertFiltersResponseSchema>;
